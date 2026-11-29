import ApiDoc "../lib/ApiDoc";

/// Serves the Markdown guide to the backend API for AI agents. The mixin has
/// no parameters and adds no persistent state.
mixin () {
  /// Returns a Markdown guide to the backend API: what each method does, who
  /// may call it, limits, and which calls change state. Takes no sign-in.
  public query func getApiDoc() : async Text { ApiDoc.markdown };
};
