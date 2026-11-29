import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import { test; suite; expect } "mo:test";
import Notes "../src/lib/Notes";

let alice = Principal.fromText("aaaaa-aa");
let bob = Principal.fromText("2vxsx-fae");
let day = 86_400_000_000_000;

func idOf(r : { #ok : Nat; #err : Text }) : Nat = switch r { case (#ok n) n; case (#err _) 999_999 };

suite("Notes", func() {
  test("ids increase from 0, list is newest first and text is trimmed", func() {
    let s = Notes.empty();
    expect.nat(idOf(Notes.add(s, alice, "a", "  one ", 5))).equal(0);
    expect.nat(idOf(Notes.add(s, bob, "a", "two", 6))).equal(1);
    ignore Notes.add(s, bob, "b", "other", 7);
    let l = Notes.list(s, "a");
    expect.nat(l.size()).equal(2);
    expect.nat(l[0].id).equal(1);
    expect.text(l[1].text).equal("one");
    expect.int(l[1].createdAt).equal(5);
    expect.nat(Notes.list(s, "zzz").size()).equal(0);
  });

  test("empty and too long notes are rejected", func() {
    let s = Notes.empty();
    expect.bool(Notes.add(s, alice, "a", "  \n ", 0) == #err("Note is empty.")).isTrue();
    var long = "";
    for (_ in Nat.range(0, 500)) long #= "é";
    expect.nat(idOf(Notes.add(s, alice, "a", long, 0))).equal(0);
    expect.bool(Notes.add(s, alice, "a", long # "x", 0) == #err("Note is longer than 500 characters.")).isTrue();
    expect.nat(Notes.list(s, "a").size()).equal(1);
  });

  test("daily limit survives deletes and resets on a new day", func() {
    let s = Notes.empty();
    for (i in Nat.range(0, 20)) ignore Notes.add(s, alice, "a", "n", day + i);
    expect.bool(Notes.add(s, alice, "a", "n", day + 30) == #err("You can add at most 20 notes a day.")).isTrue();
    ignore Notes.remove(s, alice, 0);
    expect.bool(Notes.add(s, alice, "a", "n", day + 31) == #err("You can add at most 20 notes a day.")).isTrue();
    expect.nat(idOf(Notes.add(s, bob, "a", "n", day + 31))).equal(20);
    expect.nat(idOf(Notes.add(s, alice, "a", "n", 2 * day))).equal(21);
  });

  test("remove checks author and existence, ids are not reused", func() {
    let s = Notes.empty();
    ignore Notes.add(s, alice, "a", "n", 0);
    expect.bool(Notes.remove(s, bob, 0) == #err("Only the author can delete this note.")).isTrue();
    expect.bool(Notes.remove(s, alice, 5) == #err("Note not found.")).isTrue();
    expect.bool(Notes.remove(s, alice, 0) == #ok).isTrue();
    expect.bool(Notes.remove(s, alice, 0) == #err("Note not found.")).isTrue();
    expect.nat(Notes.list(s, "a").size()).equal(0);
    expect.nat(idOf(Notes.add(s, alice, "a", "n", 0))).equal(1);
  });
});
