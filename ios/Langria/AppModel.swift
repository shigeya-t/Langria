import SwiftUI
import UIKit

/// What the translation pane shows. Messages are kept as cases rather than
/// text so that switching the UI language redraws them.
enum Pane {
  case empty, translating, noKey, noTarget, locked
  /// The OpenAI-compatible API has no base URL or model name yet.
  case noSettings
  /// Waiting out a per-minute limit, or a busy model, until `until`, then sending again.
  case waiting(until: Date, perMinute: Int?, busy: Bool, provider: Provider, model: String)
  case result(String)
  case failure(TranslationError, Provider, String)
}

/// The translation screen's state, following app.js: settings in
/// UserDefaults under the web app's localStorage names, a 700 ms pause before
/// translating, and replies to older requests dropped.
@MainActor
final class AppModel: ObservableObject {
  private let defaults = UserDefaults.standard
  let shared: Shared

  @Published var provider: Provider { didSet { defaults.set(provider.rawValue, forKey: "langria-provider"); textChanged() } }
  /// The base URL of the OpenAI-compatible API, normalized, or "".
  @Published private(set) var baseURL: String
  @Published private(set) var target: String
  @Published var customTarget: String { didSet { defaults.set(customTarget.trimmingCharacters(in: .whitespaces), forKey: "langria-target-custom"); if target == Shared.customTarget { textChanged() } } }
  @Published var mode: TranslationMode { didSet { defaults.set(mode.rawValue, forKey: "langria-mode"); textChanged() } }
  @Published var source = "" { didSet { if source != oldValue { textChanged() } } }
  @Published private(set) var pane: Pane = .empty
  @Published private(set) var statusKey = "status.ready"
  @Published private(set) var image: UIImage?
  @Published private(set) var recognizing = false
  @Published private(set) var unlocking = false
  @Published var unlockError = ""
  @Published var toast: String?
  /// The decrypted keys, or nil while locked.
  @Published private(set) var keys: [String: String]?
  @Published private(set) var locked = KeyStore.isLocked
  static let autoDictation = "auto"
  /// The language picked for voice input, a target or `autoDictation`.
  @Published var dictationChoice: String { didSet { defaults.set(dictationChoice, forKey: "langria-dictation-language") } }
  /// The target in the list that matches the device's language.
  let deviceLanguage: String
  @Published private(set) var listening = false
  /// Goes up when it is a good moment to ask for a rating (see countDayOfUse).
  @Published private(set) var reviewRequests = 0
  @Published private(set) var speaking = false

  private let dictation = Dictation()
  private let speaker = Speaker()

  private var latestRequest = 0
  /// Set while the text has changed since the result on screen was made.
  private var stale = false
  private var pending: Task<Void, Never>?
  private var unlockPrompted = false
  private var toastTask: Task<Void, Never>?

  init(shared: Shared) {
    self.shared = shared
    provider = Provider(rawValue: defaults.string(forKey: "langria-provider") ?? "") ?? .openai
    mode = TranslationMode(rawValue: defaults.string(forKey: "langria-mode") ?? "") ?? .faithful
    customTarget = defaults.string(forKey: "langria-target-custom") ?? ""
    baseURL = Provider.normalizedBaseURL(defaults.string(forKey: Provider.baseURLKey) ?? "")
    // Until a target is chosen it follows the UI language.
    let stored = defaults.string(forKey: "langria-target") ?? ""
    target = stored == Shared.customTarget || shared.targets.contains(stored) ? stored : shared.defaultTarget
    let device = Locale.preferredLanguages.first ?? "en"
    deviceLanguage = shared.targets.first { Self.matches(shared.locales[$0], device) } ?? shared.targets.first { Self.matches(shared.locales[$0], String(device.prefix(2))) } ?? "English"
    let spoken = defaults.string(forKey: "langria-dictation-language") ?? ""
    dictationChoice = shared.targets.contains(spoken) ? spoken : Self.autoDictation
    speaker.onChange = { [weak self] in self?.speaking = $0 }
    if Screenshots.enabled {
      keys = Screenshots.keys
      // didSet does not run inside init.
      if let text = Screenshots.source { source = text; textChanged() }
      // Loaded once the app is running: a UIImage made in App.init leaves the app without its accent color.
      if let path = Screenshots.image { Task { if let picked = UIImage(contentsOfFile: path) { await read(picked) } } }
    } else if !locked {
      Task { await loadKeys(quiet: true) }
    }
  }

  /// Stores the target, so it no longer follows the UI language.
  private func setTarget(_ next: String) {
    target = next
    defaults.set(next, forKey: "langria-target")
    if shared.targets.contains(next) && next != deviceLanguage { defaults.set(next, forKey: "langria-dictation-other") }
  }

  /// Remembers the language last translated from, kept with the target as a
  /// pair: text in the target language is translated back into it (see pairedTarget).
  private func rememberSource(_ text: String) {
    guard target != Shared.customTarget, let original = LanguageDetector.detect(text), original != target else { return }
    defaults.set(original, forKey: "langria-pair-source")
  }

  /// The language to translate into instead of the target, when the text is in
  /// the target language and another language was last translated into it.
  private func pairedTarget(_ text: String) -> String? {
    guard let paired = defaults.string(forKey: "langria-pair-source"), shared.targets.contains(paired), paired != target, target != Shared.customTarget else { return nil }
    return LanguageDetector.detect(text) == target ? paired : nil
  }

  /// The language voice input listens in. Auto assumes you speak the
  /// device's language, unless you are translating into it: then the other
  /// person's, the last target that was not the device's language. So the
  /// swap button switches it too.
  var dictationLanguage: String { dictationChoice == Self.autoDictation ? autoDictationLanguage : dictationChoice }

  var autoDictationLanguage: String {
    guard target == deviceLanguage else { return deviceLanguage }
    let other = defaults.string(forKey: "langria-dictation-other") ?? ""
    return shared.targets.contains(other) && other != deviceLanguage ? other : shared.targets.first { $0 != deviceLanguage } ?? "English"
  }

  /// The target picked in the menu.
  func pickTarget(_ next: String) {
    setTarget(next)
    if next == Shared.customTarget && customTarget.trimmingCharacters(in: .whitespaces).isEmpty { return }
    textChanged()
  }

  /// Called when the UI language changes: a target never picked follows it.
  func uiLanguageChanged() {
    if defaults.string(forKey: "langria-target") == nil { target = shared.defaultTarget }
  }

  func model(for provider: Provider) -> String { defaults.string(forKey: provider.modelKey).flatMap { $0.isEmpty ? nil : $0 } ?? provider.defaultModel }
  var currentModel: String { model(for: provider) }

  /// The language name sent to the model, or "" when "Other" is chosen but left blank.
  var targetLanguage: String { target == Shared.customTarget ? customTarget.trimmingCharacters(in: .whitespaces) : target }

  var characterCount: String {
    shared.t("web.characters", ["count": source.count.formatted(.number.locale(Locale(identifier: shared.language)))])
  }

  // MARK: Translating

  func textChanged() {
    pending?.cancel()
    latestRequest += 1
    stale = true
    speaker.stop()
    let text = source.trimmingCharacters(in: .whitespacesAndNewlines)
    if text.isEmpty { pane = .empty; statusKey = "status.ready"; return }
    pending = Task { [weak self] in
      try? await Task.sleep(for: .milliseconds(700))
      guard !Task.isCancelled else { return }
      await self?.translate(text)
    }
  }

  private func translate(_ text: String) async {
    latestRequest += 1
    let request = latestRequest
    guard let keys else {
      pane = .locked
      statusKey = "status.locked"
      // Ask once on the first locked translation; after that the pane's button does.
      if !unlockPrompted { unlockPrompted = true; await unlock(quiet: true) }
      return
    }
    let key = keys[provider.rawValue] ?? ""
    if provider == .compatible {
      guard !baseURL.isEmpty, !currentModel.isEmpty else { pane = .noSettings; statusKey = "status.noSettings"; return }
    } else if key.isEmpty {
      pane = .noKey
      statusKey = "status.noKey"
      return
    }
    if let paired = pairedTarget(text) {
      defaults.set(target, forKey: "langria-pair-source")
      setTarget(paired)
      show(shared.t("web.pairedTarget", ["lang": shared.languageLabel(paired)]))
    }
    let language = targetLanguage
    guard !language.isEmpty else { pane = .noTarget; statusKey = "status.noTarget"; return }
    let provider = provider, model = currentModel, baseURL = baseURL
    pane = .translating
    statusKey = "status.translating"
    do {
      var translator = Translator(provider: provider, model: model, key: key, language: language, mode: mode, baseURL: baseURL)
      if target == Shared.customTarget {
        translator = Translator(provider: provider, model: model, key: key, language: await translator.resolvedLanguage(), mode: mode, baseURL: baseURL)
        guard request == latestRequest else { return }
      }
      translator.onWait = { [weak self] until, perMinute, busy in
        await MainActor.run {
          guard let self, request == self.latestRequest else { return }
          self.pane = .waiting(until: until, perMinute: perMinute, busy: busy, provider: provider, model: model)
        }
      }
      let result = try await translator.translate(text)
      guard request == latestRequest else { return }
      let trimmed = result.trimmingCharacters(in: .whitespacesAndNewlines)
      if trimmed.isEmpty { throw TranslationError.empty }
      rememberSource(text)
      pane = .result(trimmed)
      stale = false
      statusKey = "status.done"
      countDayOfUse()
      Screenshots.ready()
    } catch is CancellationError {
    } catch {
      guard request == latestRequest else { return }
      pane = .failure(error as? TranslationError ?? .unexpected(error.localizedDescription), provider, model)
      statusKey = "status.error"
    }
  }

  /// The days of use, counted by their first translation, after which a rating is asked for.
  private static let reviewDays = [3, 10, 30]

  /// Asks for a rating right after a translation worked, on someone's third,
  /// tenth and thirtieth day of use. Days rather than translations, as typing
  /// one sentence can translate many times. The system decides whether the
  /// prompt is shown (three times a year at most).
  private func countDayOfUse() {
    guard !Screenshots.enabled else { return }
    let today = Calendar.current.startOfDay(for: .now).timeIntervalSinceReferenceDate
    guard defaults.double(forKey: "langria-review-day") != today else { return }
    defaults.set(today, forKey: "langria-review-day")
    let days = defaults.integer(forKey: "langria-review-days") + 1
    defaults.set(days, forKey: "langria-review-days")
    if Self.reviewDays.contains(days) { reviewRequests += 1 }
  }

  /// Sends the text again at once, after a failed translation.
  func retry() {
    let text = source.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !text.isEmpty else { return }
    pending?.cancel()
    pending = Task { [weak self] in await self?.translate(text) }
  }

  var result: String? { if !stale, case .result(let text) = pane { text } else { nil } }

  func message(for error: TranslationError, provider: Provider, model: String) -> String {
    error.message(provider: provider, model: model, t: shared.t)
  }

  func clear() {
    source = ""
    image = nil
  }

  /// Puts text from another app (the Translate with Langria action) into the
  /// original pane and translates it without the usual wait.
  func receive(_ text: String) {
    if listening { dictation.stop(); listening = false }
    image = nil
    source = text
    let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else { return }
    pending?.cancel()
    pending = Task { [weak self] in await self?.translate(trimmed) }
  }

  /// Only a finished translation can be swapped; while one is pending the
  /// pane would still hold the previous result.
  func swap() {
    guard let text = result else { return }
    let originalText = source.trimmingCharacters(in: .whitespacesAndNewlines)
    image = nil
    if let original = LanguageDetector.detect(originalText), original != target {
      // The original is already the translation of the new input, so show it
      // as is and make its language the new target.
      defaults.set(target, forKey: "langria-pair-source")
      setTarget(original)
      source = text
      pending?.cancel()
      latestRequest += 1
      pane = .result(originalText)
      stale = false
      statusKey = "status.done"
      show(shared.t("web.swapped", ["lang": shared.languageLabel(original)]))
    } else {
      source = text
      show(shared.t("web.copiedToSource"))
    }
  }

  func copy(_ text: String?) {
    guard let text, !text.isEmpty else { return }
    UIPasteboard.general.string = text
    show(shared.t("copied"))
  }

  func show(_ message: String) {
    toast = message
    toastTask?.cancel()
    toastTask = Task { [weak self] in
      try? await Task.sleep(for: .milliseconds(1800))
      guard !Task.isCancelled else { return }
      self?.toast = nil
    }
  }

  // MARK: Voice input and reading aloud

  private static func matches(_ locale: String?, _ device: String) -> Bool {
    guard let locale else { return false }
    // "zh-Hant-TW" and "zh-TW" both point to Traditional Chinese.
    let simplify = { (tag: String) in tag.replacingOccurrences(of: "-Hans", with: "").replacingOccurrences(of: "-Hant", with: "") }
    let a = simplify(locale).lowercased(), b = simplify(device).lowercased()
    return a == b || (!b.contains("-") && a.hasPrefix(b + "-"))
  }

  func toggleDictation() async {
    if listening { dictation.stop(); listening = false; return }
    speaker.stop()
    let language = dictationLanguage
    // What is already in the pane stays; speech is added on a new line.
    let base = source.trimmingCharacters(in: .whitespacesAndNewlines)
    do {
      try await dictation.start(locale: Locale(identifier: shared.locales[language] ?? "en-US")) { [weak self] text in
        guard let self else { return }
        self.source = base.isEmpty ? text : "\(base)\n\(text)"
      } onEnd: { [weak self] error in
        guard let self else { return }
        self.listening = false
        if let error { self.show(self.shared.t("ios.speechFailed", ["detail": error.localizedDescription])) }
      }
      listening = true
    } catch Dictation.Failure.denied {
      show(shared.t("ios.speechDenied"))
    } catch Dictation.Failure.unavailable {
      show(shared.t("ios.speechUnavailable", ["lang": shared.languageLabel(language)]))
    } catch {
      dictation.stop()
      show(shared.t("ios.speechFailed", ["detail": error.localizedDescription]))
    }
  }

  /// The status to show once reading text from a photo ends.
  private var restingStatus: String {
    switch pane {
    case .translating, .waiting: "status.translating"
    case .result: "status.done"
    case .failure: "status.error"
    case .locked: "status.locked"
    case .noKey: "status.noKey"
    case .noSettings: "status.noSettings"
    case .noTarget: "status.noTarget"
    case .empty: "status.ready"
    }
  }

  func toggleSpeaking() {
    if speaking { speaker.stop(); speaking = false; return }
    guard let text = result else { return }
    if !speaker.speak(text, language: target == Shared.customTarget ? nil : shared.locales[target]) {
      show(shared.t("ios.speakUnavailable", ["lang": target == Shared.customTarget ? targetLanguage : shared.languageLabel(target)]))
    }
  }

  // MARK: Reading text from photos

  func read(_ picked: UIImage) async {
    image = picked
    recognizing = true
    statusKey = "ios.reading"
    // Unless a newer photo is still being read.
    defer { if image === picked || image == nil { recognizing = false } }
    do {
      let text = try await TextRecognizer.recognize(picked)
      guard image === picked else { return }
      if text.isEmpty {
        show(shared.t("ios.noText"))
        statusKey = restingStatus
        return
      }
      source = text
    } catch {
      guard image === picked else { return }
      show(shared.t("ios.ocrFailed"))
      statusKey = "status.error"
    }
  }

  func removeImage() { image = nil }

  // MARK: Keys

  /// No key for any service yet, nor an OpenAI-compatible server: the translation pane shows how to get one.
  var needsSetup: Bool { baseURL.isEmpty && keys.map { $0.values.allSatisfy(\.isEmpty) } ?? false }

  var lockMethod: String { KeyStore.biometryName ?? shared.t("ios.passcode") }

  func unlock(quiet: Bool = false) async {
    guard !unlocking, keys == nil else { return }
    unlocking = true
    unlockError = ""
    defer { unlocking = false }
    await loadKeys(quiet: quiet)
    if keys != nil {
      if locked { show(shared.t("unlocked")) }
      textChanged()
    }
  }

  private func loadKeys(quiet: Bool) async {
    do {
      keys = try await KeyStore.load(reason: shared.t("ios.unlockReason"))
    } catch KeyStore.Failure.cancelled {
      // A prompt started without a tap may be dismissed; the button is right there.
      if !quiet { unlockError = shared.t("vault.cancelled") }
    } catch {
      unlockError = describe(error)
    }
  }

  /// Locks again when the app goes to the background, if the lock is on.
  func didEnterBackground() {
    if listening { dictation.stop(); listening = false }
    guard locked else { return }
    keys = nil
    unlockPrompted = false
    if case .result = pane {} else if source.isEmpty { pane = .empty } else { pane = .locked; statusKey = "status.locked" }
  }

  /// `baseURL` is for the OpenAI-compatible API, already normalized.
  func save(key: String, model: String, baseURL: String = "", for provider: Provider) throws {
    if let keys {
      var next = keys
      next[provider.rawValue] = key
      do {
        try KeyStore.save(next, locked: locked)
      } catch {
        // Saving deletes the old item first; put the keys back as they were.
        try? KeyStore.save(keys, locked: locked)
        throw error
      }
      self.keys = next
    }
    if provider == .compatible {
      self.baseURL = baseURL
      defaults.set(baseURL, forKey: Provider.baseURLKey)
    }
    let trimmed = model.trimmingCharacters(in: .whitespaces)
    defaults.set(trimmed.isEmpty ? provider.defaultModel : trimmed, forKey: provider.modelKey)
    // The settings sheet, still open, says it was saved.
    textChanged()
  }

  func setLock(_ on: Bool) throws {
    guard let keys, on != locked else { return }
    do {
      try KeyStore.save(keys, locked: on)
    } catch {
      // Saving deletes the old item first; put the keys back as they were.
      try? KeyStore.save(keys, locked: locked)
      throw error
    }
    locked = on
  }

  func describe(_ error: Error) -> String {
    switch error {
    case KeyStore.Failure.noPasscode: shared.t("ios.noPasscode")
    case KeyStore.Failure.cancelled: shared.t("vault.cancelled")
    case KeyStore.Failure.keychain(let status): shared.t("ios.keychainError", ["detail": (SecCopyErrorMessageString(status, nil) as String?) ?? String(status)])
    default: error.localizedDescription
    }
  }
}
