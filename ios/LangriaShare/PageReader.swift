import UIKit
import WebKit

/// Reads the text of a page shared only as a URL (by apps other than Safari,
/// which hand over the page itself). It loads the page in an invisible web
/// view, with no cookies or storage kept, and runs Preprocess.js on it as
/// Safari would.
@MainActor
final class PageReader: NSObject, WKNavigationDelegate {
  /// The longest wait for the page; what it shows by then is read.
  static let timeout: Duration = .seconds(10)
  /// How often the page is read while it loads.
  static let interval: Duration = .milliseconds(500)
  /// Text this long is taken for the story rather than a page still being built.
  static let enough = 200

  private let webView: WKWebView
  private var finished = false
  private var failed = false

  init(in view: UIView) {
    let configuration = WKWebViewConfiguration()
    configuration.websiteDataStore = .nonPersistent()
    configuration.mediaTypesRequiringUserActionForPlayback = .all
    // Without it some sites take the web view for an unknown browser and serve a bare page.
    configuration.applicationNameForUserAgent = "Version/26.0 Mobile/15E148 Safari/604.1"
    webView = WKWebView(frame: view.bounds, configuration: configuration)
    super.init()
    webView.navigationDelegate = self
    // In the hierarchy (behind the sheet) so the page lays out and runs as if shown.
    webView.alpha = 0
    webView.isUserInteractionEnabled = false
    view.insertSubview(webView, at: 0)
  }

  /// The page's main text, or nil when it could not be read.
  func text(at url: URL) async -> String? {
    defer { webView.stopLoading(); webView.removeFromSuperview() }
    guard let script = Bundle.main.url(forResource: "Preprocess", withExtension: "js").flatMap({ try? String(contentsOf: $0, encoding: .utf8) }) else { return nil }
    let body = script + "\nif (document.readyState === 'loading') return null;\nreturn await new Promise(function (resolve) { ExtensionPreprocessingJS.run({ completionFunction: resolve }); });"
    webView.load(URLRequest(url: url))
    // Heavy pages take long to finish loading (ads, trackers), but the story is
    // usually there much sooner: read it as soon as it is there and stops growing.
    let start = ContinuousClock.now
    var last = ""
    var readsSinceFinish = 0
    while !failed {
      try? await Task.sleep(for: Self.interval)
      if finished { readsSinceFinish += 1 }
      // Pages that build the story with scripts may not have it yet at the load event.
      let done = readsSinceFinish >= 4 || ContinuousClock.now - start >= Self.timeout
      let result = try? await webView.callAsyncJavaScript(body, contentWorld: .defaultClient) as? [String: Any]
      let text = (result?["text"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
      if text.count >= Self.enough && text.count == last.count { return text }
      if done { return text.isEmpty ? (last.isEmpty ? nil : last) : text }
      if !text.isEmpty { last = text }
    }
    return nil
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { finished = true }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finished = true }
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed = true }

  /// Stays on the web: a link to another app or a download is not followed.
  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
    ["http", "https"].contains(action.request.url?.scheme?.lowercased() ?? "") ? .allow : .cancel
  }
}
