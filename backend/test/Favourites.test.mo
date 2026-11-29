import Map "mo:core/Map";
import Set "mo:core/Set";
import Principal "mo:core/Principal";
import { test; suite; expect } "mo:test";
import Favourites "../src/lib/Favourites";

let alice = Principal.fromText("aaaaa-aa");
let bob = Principal.fromText("2vxsx-fae");

func newStore() : Favourites.Store = Map.empty<Principal, Set.Set<Text>>();

suite("Favourites", func() {
  test("add then has is true", func() {
    let s = newStore();
    Favourites.add(s, alice, "apple-cake");
    expect.bool(Favourites.has(s, alice, "apple-cake")).isTrue();
  });

  test("has is false for another recipe or another user", func() {
    let s = newStore();
    Favourites.add(s, alice, "apple-cake");
    expect.bool(Favourites.has(s, alice, "pancakes")).isFalse();
    expect.bool(Favourites.has(s, bob, "apple-cake")).isFalse();
  });

  test("adding the same id twice keeps one entry", func() {
    let s = newStore();
    Favourites.add(s, alice, "apple-cake");
    Favourites.add(s, alice, "apple-cake");
    Favourites.remove(s, alice, "apple-cake");
    expect.bool(Favourites.has(s, alice, "apple-cake")).isFalse();
    expect.bool(Favourites.hasAny(s, alice)).isFalse();
  });

  test("remove of a missing id changes nothing", func() {
    let s = newStore();
    Favourites.add(s, alice, "apple-cake");
    Favourites.remove(s, alice, "pancakes");
    expect.bool(Favourites.has(s, alice, "apple-cake")).isTrue();
    expect.bool(Favourites.hasAny(s, alice)).isTrue();
  });

  test("remove for a user with no favourites does not trap", func() {
    let s = newStore();
    Favourites.add(s, alice, "apple-cake");
    Favourites.remove(s, bob, "apple-cake");
    expect.bool(Favourites.hasAny(s, bob)).isFalse();
    expect.bool(Favourites.has(s, alice, "apple-cake")).isTrue();
    expect.nat(Map.size(s)).equal(1);
  });

  test("hasAny follows add and last remove", func() {
    let s = newStore();
    expect.bool(Favourites.hasAny(s, alice)).isFalse();
    Favourites.add(s, alice, "a");
    Favourites.add(s, alice, "b");
    expect.bool(Favourites.hasAny(s, alice)).isTrue();
    Favourites.remove(s, alice, "a");
    expect.bool(Favourites.hasAny(s, alice)).isTrue();
    Favourites.remove(s, alice, "b");
    expect.bool(Favourites.hasAny(s, alice)).isFalse();
    expect.nat(Map.size(s)).equal(0);
  });

  test("two users are kept apart", func() {
    let s = newStore();
    Favourites.add(s, alice, "a");
    Favourites.add(s, bob, "b");
    expect.bool(Favourites.has(s, alice, "a")).isTrue();
    expect.bool(Favourites.has(s, alice, "b")).isFalse();
    expect.bool(Favourites.has(s, bob, "b")).isTrue();
    Favourites.remove(s, alice, "a");
    expect.bool(Favourites.hasAny(s, alice)).isFalse();
    expect.bool(Favourites.has(s, bob, "b")).isTrue();
  });
});
