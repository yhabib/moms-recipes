import Error "mo:core/Error";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Text "mo:core/Text";
import Prim "mo:⛔";
import RecipeImport "../lib/RecipeImport";
import Types "../types";

/// Imports a recipe from a web page. `importRecipeFromUrl` fetches the page
/// with an HTTPS outcall and returns a draft `NewRecipe` read from its
/// schema.org Recipe JSON-LD; it saves nothing. The mixin has no parameters
/// and adds no persistent state.
mixin () {
  type HttpHeader = { name : Text; value : Text };

  type HttpRequestResult = {
    status : Nat;
    headers : [HttpHeader];
    body : Blob;
  };

  type TransformArgs = {
    response : HttpRequestResult;
    context : Blob;
  };

  type HttpRequestArgs = {
    url : Text;
    max_response_bytes : ?Nat64;
    method : { #get; #head; #post };
    headers : [HttpHeader];
    body : ?Blob;
    transform : ?{
      function : shared query TransformArgs -> async HttpRequestResult;
      context : Blob;
    };
    is_replicated : ?Bool;
  };

  // The management canister, declared here because the toolchain has no `ic` package.
  transient let ic : actor { http_request : HttpRequestArgs -> async HttpRequestResult } = actor "aaaaa-aa";

  // The IC maximum; it covers the response headers and body.
  transient let maxResponseBytes = 2_000_000;

  /// Transform function of the outcall in `importRecipeFromUrl`. It makes all
  /// replicas agree even when the page has per-request content: it returns no
  /// headers and, for a 2xx status, a body holding only the parsed recipe.
  /// Callers do not need to call it.
  public query func transformRecipePage(args : TransformArgs) : async HttpRequestResult {
    let status = args.response.status;
    {
      status;
      headers = [];
      body = if (status >= 200 and status <= 299) {
        to_candid (RecipeImport.parsePage(args.response.body));
      } else "";
    };
  };

  /// Fetches the web page at `url` (an `https://` URL) with an HTTPS outcall and
  /// returns a draft recipe read from its schema.org Recipe data. Nothing is
  /// saved: review the draft and pass it to `addRecipe`. Needs a signed-in
  /// caller; returns `#err` with a short message when the URL is not
  /// acceptable, the page cannot be fetched or is over 2 MB, it answers with a
  /// non-2xx status, or it has no recipe data.
  public shared ({ caller }) func importRecipeFromUrl(url : Text) : async Result.Result<Types.NewRecipe, Text> {
    if (Principal.isAnonymous(caller)) return #err("Sign in to import a recipe");
    let pageUrl = switch (RecipeImport.checkUrl(url)) {
      case (#err message) { return #err message };
      case (#ok trimmed) { trimmed };
    };
    let headers : [HttpHeader] = [
      { name = "User-Agent"; value = "moms-recipes-canister" },
      { name = "Accept"; value = "text/html,application/xhtml+xml" },
    ];
    var requestBytes = Text.encodeUtf8(pageUrl).size();
    for (h in headers.values()) {
      requestBytes += Text.encodeUtf8(h.name).size() + Text.encodeUtf8(h.value).size();
    };
    let response = try {
      await (with cycles = Prim.costHttpRequest(Nat.toNat64(requestBytes), Nat.toNat64(maxResponseBytes))) ic.http_request({
        url = pageUrl;
        max_response_bytes = ?Nat.toNat64(maxResponseBytes);
        method = #get;
        headers;
        body = null;
        transform = ?{ function = transformRecipePage; context = "" };
        is_replicated = null;
      });
    } catch (e) {
      return #err("Could not fetch the page: " # Error.message(e));
    };
    if (response.status < 200 or response.status > 299) {
      return #err("The page returned HTTP status " # Nat.toText(response.status));
    };
    let parsed : ?Result.Result<Types.NewRecipe, Text> = from_candid (response.body);
    switch (parsed) {
      case (null) #err("Could not read the page");
      case (?r) r;
    };
  };
};
