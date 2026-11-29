import Array "mo:core/Array";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Types "../types";

/// Helpers on the recipe history store: for each user-added recipe id, the
/// previous versions kept when the recipe was updated (at most `maxVersions`,
/// oldest first). Pure logic: the caller passes the time.
module {
  /// Most versions kept per recipe; older ones are dropped.
  public let maxVersions : Nat = 20;

  /// Kept versions per recipe id, oldest first. Ids with no versions have no entry.
  public type Store = Map.Map<Text, [Types.RecipeVersion]>;

  /// A new, empty store.
  public func empty() : Store = Map.empty<Text, [Types.RecipeVersion]>();

  /// Keeps `previous` (the recipe as it was before an update) under
  /// `previous.id`, numbered one higher than the newest kept version (1 if
  /// none). If more than `maxVersions` are then kept, the oldest are dropped.
  /// Numbers are never renumbered.
  public func record(store : Store, previous : Types.Recipe, replacedAt : Int) {
    let kept = switch (Map.get(store, Text.compare, previous.id)) {
      case (?versions) versions;
      case null [];
    };
    let next : Nat = if (kept.size() == 0) 1 else kept[kept.size() - 1].version + 1;
    let all = Array.concat(kept, [{ version = next; replacedAt; recipe = previous }]);
    let trimmed = if (all.size() > maxVersions) {
      Array.tabulate<Types.RecipeVersion>(maxVersions, func i = all[all.size() - maxVersions + i]);
    } else all;
    Map.add(store, Text.compare, previous.id, trimmed);
  };

  /// Drops every version of the recipe `id`. Unknown ids are ignored.
  public func remove(store : Store, id : Text) {
    Map.remove(store, Text.compare, id);
  };

  /// Summaries of the kept versions of `id`, newest first; empty if there are none.
  public func list(store : Store, id : Text) : [Types.RecipeVersionSummary] {
    switch (Map.get(store, Text.compare, id)) {
      case (?versions) {
        let n = versions.size();
        Array.tabulate<Types.RecipeVersionSummary>(
          n,
          func i {
            let v = versions[n - 1 - i];
            { version = v.version; replacedAt = v.replacedAt; title = v.recipe.title };
          },
        );
      };
      case null [];
    };
  };

  /// The kept version number `version` of `id`, or `null` if it does not
  /// exist or was dropped.
  public func get(store : Store, id : Text, version : Nat) : ?Types.RecipeVersion {
    switch (Map.get(store, Text.compare, id)) {
      case (?versions) Array.find<Types.RecipeVersion>(versions, func v = v.version == version);
      case null null;
    };
  };
};
