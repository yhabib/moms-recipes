import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";

/// Per-principal daily limits on write calls. Each principal has a count per
/// action for the current UTC day; the counts reset at 00:00 UTC.
module {
  /// A write action that is limited per day.
  public type Action = { #addRecipe; #updateRecipe; #deleteRecipe; #favourite; #note };

  /// One principal's use on one UTC day. `day` is the UTC day number: Int.abs(now) / 86_400_000_000_000 (now = Time.now(), nanoseconds since 1970-01-01 UTC).
  public type Usage = {
    var day : Nat;
    var addRecipe : Nat;
    var updateRecipe : Nat;
    var deleteRecipe : Nat;
    var favourite : Nat;
    var note : Nat;
  };

  /// Persistent actor state: the usage of each principal. Its type must not change after it ships.
  public type Store = Map.Map<Principal, Usage>;

  let nanosPerDay : Nat = 86_400_000_000_000;

  /// Creates an empty store.
  public func empty() : Store {
    Map.empty<Principal, Usage>();
  };

  /// The daily limit of `action`.
  public func limit(action : Action) : Nat {
    switch action {
      case (#addRecipe) 20;
      case (#updateRecipe) 100;
      case (#deleteRecipe) 50;
      case (#favourite) 200;
      case (#note) 200;
    };
  };

  func message(action : Action) : Text {
    let n = Nat.toText(limit(action));
    let tail = " per day. Try again after 00:00 UTC.";
    "Daily limit reached: you can " # (
      switch action {
        case (#addRecipe) "add " # n # " recipes";
        case (#updateRecipe) "update recipes " # n # " times";
        case (#deleteRecipe) "delete " # n # " recipes";
        case (#favourite) "change your favourites " # n # " times";
        case (#note) "change your notes " # n # " times";
      }
    ) # tail;
  };

  func count(usage : Usage, action : Action) : Nat {
    switch action {
      case (#addRecipe) usage.addRecipe;
      case (#updateRecipe) usage.updateRecipe;
      case (#deleteRecipe) usage.deleteRecipe;
      case (#favourite) usage.favourite;
      case (#note) usage.note;
    };
  };

  func increment(usage : Usage, action : Action) {
    switch action {
      case (#addRecipe) usage.addRecipe += 1;
      case (#updateRecipe) usage.updateRecipe += 1;
      case (#deleteRecipe) usage.deleteRecipe += 1;
      case (#favourite) usage.favourite += 1;
      case (#note) usage.note += 1;
    };
  };

  /// Counts one call of `action` by `caller` at time `now` (Time.now()).
  /// Anonymous callers are not limited and nothing is stored for them. Returns
  /// `#err` with the message of the action, changing nothing, when the count
  /// of the day is already at the limit; otherwise adds 1 to that count.
  public func take(store : Store, caller : Principal, action : Action, now : Int) : Result.Result<(), Text> {
    if (Principal.isAnonymous(caller)) return #ok;
    let today = Int.abs(now) / nanosPerDay;
    let usage : Usage = switch (Map.get(store, Principal.compare, caller)) {
      case (?u) u;
      case null {
        let u : Usage = {
          var day = today;
          var addRecipe = 0;
          var updateRecipe = 0;
          var deleteRecipe = 0;
          var favourite = 0;
          var note = 0;
        };
        Map.add(store, Principal.compare, caller, u);
        u;
      };
    };
    if (usage.day != today) {
      usage.day := today;
      usage.addRecipe := 0;
      usage.updateRecipe := 0;
      usage.deleteRecipe := 0;
      usage.favourite := 0;
      usage.note := 0;
    };
    if (count(usage, action) >= limit(action)) return #err(message(action));
    increment(usage, action);
    #ok;
  };
};
