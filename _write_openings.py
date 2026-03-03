#!/usr/bin/env python3
"""Utility script to write openings-db.js with proper content."""
import os

lines = []
lines.append('/**')
lines.append(' * Chess openings database.')
lines.append(' * Each opening has a name, ECO code, move sequence (15-20 moves deep), and difficulty level.')
lines.append(' * difficulty: "beginner" (<1000), "intermediate" (1000-1600), "advanced" (1600-2000), "master" (2000+)')
lines.append(' */')
lines.append('const OPENINGS_DB = [')
lines.append("  // === KING'S PAWN (1.e4) ===")
lines.append('  // -- Italian Game --')

# Each opening: (name, eco, category, moves, difficulty, desc)
openings = [
    ("Italian Game: Giuoco Piano", "C54", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Bd2 Bxd2+ 8.Nbxd2 d5 9.exd5 Nxd5 10.Qb3 Na5 11.Qa4+ Nc6 12.Qb3 Na5 13.Qa4+ Nc6 14.Qb3",
     "beginner", "The Quiet Game - solid and principled with a main-line draw."),

    ("Italian Game: Evans Gambit", "C51", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d6 8.cxd4 Bb6 9.Nc3 Bg4 10.Qa4 Bd7 11.Qb3 Qf6 12.e5 dxe5 13.Ba3 Nge7 14.Nd5 Qg6 15.dxe5",
     "intermediate", "Aggressive pawn sacrifice for rapid development."),

    ("Italian Game: Classical Main Line", "C53", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Bd2 Nxe4 8.Bxb4 Nxb4 9.Bxf7+ Kxf7 10.Qb3+ d5 11.Ne5+ Ke6 12.Qxb4 Qf6 13.O-O c5 14.dxc5 Kd7 15.Nd3",
     "intermediate", "Sharp sacrificial line testing both sides."),

    ("Fried Liver Attack", "C57", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7 Kxf7 7.Qf3+ Ke6 8.Nc3 Ncb4 9.Qe4 c6 10.a3 Na6 11.d4 Nac7 12.Bg5 Qd6 13.dxe5 Qg6 14.Qd4 Nf4 15.O-O-O Be7",
     "beginner", "Wild sacrificial attack - fun at lower levels!"),
]

# Ruy Lopez
ruy_lopez = [
    ("Ruy Lopez: Morphy Defense", "C78", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Na5 10.Bc2 c5 11.d4 Qc7 12.Nbd2 Nc6 13.d5 Nd8 14.Nf1 Ne8 15.g4 g6",
     "intermediate", "Classical main line with deep strategic play."),

    ("Ruy Lopez: Berlin Defense", "C67", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8 9.h3 Ke8 10.Nc3 h5 11.Bf4 Be7 12.Rad1 Be6 13.Ng5 Rh6 14.g3 Bxg5 15.Bxg5 Rg6 16.h4 f6",
     "advanced", "The Berlin Wall - rock-solid endgame approach."),

    ("Ruy Lopez: Marshall Attack", "C89", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6 12.d4 Bd6 13.Re1 Qh4 14.g3 Qh3 15.Be3 Bg4 16.Qd3 Rae8",
     "master", "Famous sacrificial attack requiring deep preparation."),

    ("Ruy Lopez: Closed Breyer", "C94", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Nb8 10.d4 Nbd7 11.Nbd2 Bb7 12.Bc2 Re8 13.Nf1 Bf8 14.Ng3 g6 15.a4 c5 16.d5 c4",
     "advanced", "Breyer variation - deep strategic maneuvering."),
]

scotch = [
    ("Scotch Game: Classical", "C45", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nxc6 Qf6 6.Qd2 dxc6 7.Nc3 Be6 8.Qf4 Qxf4 9.Bxf4 Bd6 10.Bxd6 cxd6 11.O-O-O Nf6 12.f3 O-O 13.Be2 Rfe8 14.Rhe1 Nd7 15.Bf1 Ne5",
     "intermediate", "Solid classical line leading to balanced endgame."),

    ("Scotch Gambit: Main Line", "C44", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Nf6 5.e5 d5 6.Bb5 Ne4 7.Nxd4 Bd7 8.Bxc6 bxc6 9.O-O Bc5 10.Be3 Qe7 11.Nd2 Nxd2 12.Qxd2 Bxd4 13.Bxd4 O-O 14.f4 Rfe8 15.Rae1 f6",
     "intermediate", "Rapid development with tactical chances."),
]

kings_gambit = [
    ("King's Gambit Accepted", "C36", "1.e4 e5",
     "1.e4 e5 2.f4 exf4 3.Nf3 d5 4.exd5 Nf6 5.Bc4 Nxd5 6.O-O Be7 7.Bxd5 Qxd5 8.Nc3 Qa5 9.d4 O-O 10.Bxf4 Bg4 11.Qd2 Nc6 12.Rae1 Rad8 13.a3 Bf6 14.Nd5 Bxf3 15.Rxf3 Bxd4+",
     "intermediate", "Dynamic gambit with sharp tactical play."),
]

petrov = [
    ("Petrov's Defense: Classical", "C42", "1.e4 e5",
     "1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3 Nc6 7.O-O Be7 8.c4 Nb4 9.Be2 O-O 10.Nc3 Bf5 11.a3 Nxc3 12.bxc3 Nc6 13.Re1 Re8 14.cxd5 Qxd5 15.Bf4 Rac8",
     "advanced", "Solid main line requiring precise play."),
]

vienna = [
    ("Vienna Gambit", "C29", "1.e4 e5",
     "1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Nf3 Be7 6.d3 Nxc3 7.bxc3 O-O 8.Be2 c5 9.O-O Nc6 10.d4 Bg4 11.Be3 Rc8 12.Qd2 cxd4 13.cxd4 f6 14.exf6 Bxf6 15.Rab1 Qd7",
     "intermediate", "Aggressive King's Gambit-style attack."),
]

philidor = [
    ("Philidor Defense: Main Line", "C41", "1.e4 e5",
     "1.e4 e5 2.Nf3 d6 3.d4 Nf6 4.Nc3 Nbd7 5.Bc4 Be7 6.O-O O-O 7.a4 c6 8.Re1 b5 9.Ba2 a5 10.dxe5 dxe5 11.Qe2 Qc7 12.Bg5 Bb7 13.Rad1 Rfe8 14.Nh4 Nf8 15.Nf5 Bc5",
     "beginner", "Solid setup - good for learning pawn structures."),
]

sicilian = [
    ("Sicilian: Najdorf Main Line", "B99", "Sicilian",
     "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Be7 8.Qf3 Qc7 9.O-O-O Nbd7 10.g4 b5 11.Bxf6 Nxf6 12.g5 Nd7 13.a3 Rb8 14.h4 b4 15.axb4 Rxb4 16.Bh3 Bb7",
     "advanced", "Bobby Fischer's weapon - deeply theoretical."),

    ("Sicilian: Dragon Yugoslav Attack", "B77", "Sicilian",
     "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Ne5 12.h4 h5 13.Bg5 Rc5 14.Kb1 b5 15.g4 hxg4 16.h5 Nxh5",
     "advanced", "Fiery opposite-side castling battle."),

    ("Sicilian: Sveshnikov", "B33", "Sicilian",
     "1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e5 6.Ndb5 d6 7.Bg5 a6 8.Na3 b5 9.Nd5 Be7 10.Bxf6 Bxf6 11.c3 O-O 12.Nc2 Bg5 13.a4 bxa4 14.Rxa4 a5 15.Bc4 Rb8 16.b3 Kh8",
     "advanced", "Dynamic and unbalanced - theoretical battleground."),

    ("Sicilian: Accelerated Dragon", "B36", "Sicilian",
     "1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.Be2 d6 9.O-O Bd7 10.Qd2 Nxd4 11.Bxd4 Bc6 12.f3 a5 13.b3 Nd7 14.Be3 Nc5 15.Rab1 Qb6",
     "intermediate", "Streamlined Dragon avoiding the Yugoslav Attack."),

    ("Sicilian: Scheveningen", "B85", "Sicilian",
     "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 6.Be2 Be7 7.O-O O-O 8.f4 Nc6 9.Be3 a6 10.Qe1 Qc7 11.Qg3 Bd7 12.a4 b6 13.Kh1 Bc8 14.Rad1 Bb7 15.Bf3 Nxd4 16.Bxd4 Bc6",
     "advanced", "Flexible pawn structure with rich middlegame play."),

    ("Sicilian: Alapin", "B22", "Sicilian",
     "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3 e6 12.O-O Be7 13.Qg4 O-O 14.Rd1 Rfd8 15.Be3 Rac8",
     "beginner", "Simple anti-Sicilian, aims for a strong center."),

    ("Sicilian: Rossolimo", "B31", "Sicilian",
     "1.e4 c5 2.Nf3 Nc6 3.Bb5 g6 4.Bxc6 dxc6 5.d3 Bg7 6.h3 Nf6 7.Nc3 O-O 8.Be3 b6 9.Qd2 e5 10.O-O Be6 11.Bh6 Qd6 12.Bxg7 Kxg7 13.Nh2 Nd7 14.f4 f6 15.Rf3 Rad8",
     "intermediate", "Modern anti-Sicilian popular at all levels."),

    ("Sicilian: Smith-Morra Gambit", "B21", "Sicilian",
     "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1 e5 10.Be3 O-O 11.Rac1 a6 12.Bb3 Qa5 13.h3 Be6 14.Bxe6 fxe6 15.Nd5 Qd8",
     "beginner", "Sacrifices a pawn for fast development."),

    ("Sicilian: Open Main Line", "B56", "Sicilian",
     "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 Nc6 6.Bg5 e6 7.Qd2 a6 8.O-O-O Bd7 9.f4 Be7 10.Nf3 b5 11.Bxf6 gxf6 12.Kb1 Qb6 13.Bd3 O-O-O 14.Rhe1 Kb8 15.Nd5 exd5 16.exd5 Ne5",
     "intermediate", "Rich middlegame with many plans for both sides."),
]

french = [
    ("French: Advance Variation", "C02", "French",
     "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 Nh6 7.b4 cxd4 8.cxd4 Nf5 9.Bb2 Be7 10.Bd3 Bd7 11.O-O Rc8 12.Bxf5 exf5 13.Nc3 Be6 14.Na4 Qa7 15.Nc5 Bxc5 16.bxc5",
     "beginner", "Clear pawn chain structure, easy to understand."),

    ("French: Winawer Main Line", "C18", "French",
     "1.e4 e6 2.d4 d5 3.Nc3 Bb4 4.e5 c5 5.a3 Bxc3+ 6.bxc3 Ne7 7.Qg4 Qc7 8.Qxg7 Rg8 9.Qxh7 cxd4 10.Ne2 Nbc6 11.f4 dxc3 12.Qd3 Bd7 13.Nxc3 Nf5 14.Rb1 O-O-O 15.Be2 d4 16.Nb5 Qb6",
     "advanced", "Sharp and complex - requires deep preparation."),

    ("French: Classical Steinitz", "C11", "French",
     "1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.e5 Nfd7 5.f4 c5 6.Nf3 Nc6 7.Be3 cxd4 8.Nxd4 Bc5 9.Qd2 O-O 10.O-O-O a6 11.Nb3 Bb4 12.Bd3 b5 13.Kb1 Qc7 14.Rhf1 Bb7 15.Qe1 Nb6",
     "intermediate", "Traditional main line with rich theory."),

    ("French: Tarrasch", "C05", "French",
     "1.e4 e6 2.d4 d5 3.Nd2 Nf6 4.e5 Nfd7 5.Bd3 c5 6.c3 Nc6 7.Ne2 cxd4 8.cxd4 f6 9.exf6 Nxf6 10.O-O Bd6 11.Nf3 Qc7 12.Bf4 Bxf4 13.Nxf4 O-O 14.Re1 Bd7 15.Rc1 Qb8 16.Qb3 Kh8",
     "intermediate", "Avoids pin on Nc3, keeps options flexible."),
]

caro_kann = [
    ("Caro-Kann: Advance", "B12", "Caro-Kann",
     "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 Nd7 6.O-O Ne7 7.Nbd2 h6 8.Nb3 g5 9.Bd2 Bg7 10.c3 Ng6 11.Be1 O-O 12.a4 a5 13.Na1 f6 14.Nc2 Qe7 15.exf6 Bxf6",
     "intermediate", "Space advantage for White, counterplay for Black."),

    ("Caro-Kann: Classical", "B19", "Caro-Kann",
     "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 11.Bf4 Ngf6 12.O-O-O Be7 13.Kb1 O-O 14.Ne4 Nxe4 15.Qxe4 Nf6 16.Qe2 Qd5",
     "advanced", "Main line with rich tactical possibilities."),

    ("Caro-Kann: Two Knights", "B11", "Caro-Kann",
     "1.e4 c6 2.Nf3 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Qe2 Nxe4 6.Qxe4 Nd7 7.Bc4 Nf6 8.Qd3 g6 9.O-O Bg7 10.Re1 O-O 11.c3 b5 12.Bb3 Bb7 13.d4 Nd5 14.Bd2 a5 15.a3 e6",
     "intermediate", "Modern setup avoiding the main lines."),
]

other_e4 = [
    ("Pirc Defense: Austrian Attack", "B09", "Other 1.e4",
     "1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.f4 Bg7 5.Nf3 O-O 6.e5 Nfd7 7.h4 c5 8.h5 cxd4 9.hxg6 fxg6 10.Qxd4 dxe5 11.Qf2 Nc6 12.Bc4+ Kh8 13.fxe5 Ndxe5 14.Nxe5 Nxe5 15.Bf4 Nxc4",
     "intermediate", "Aggressive kingside attack against the Pirc."),

    ("Scandinavian: Modern Main Line", "B01", "Other 1.e4",
     "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bf5 6.Bc4 e6 7.Bd2 c6 8.Qe2 Bb4 9.O-O-O Nbd7 10.d5 Qc7 11.dxe6 fxe6 12.Nd4 Bg6 13.g4 O-O 14.g5 Nd5 15.Nxd5 exd5",
     "beginner", "Easy to learn, gets the queen active early."),

    ("Alekhine's Defense: Modern", "B04", "Other 1.e4",
     "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 g6 5.Bc4 Nb6 6.Bb3 Bg7 7.Ng5 e6 8.Qf3 Qe7 9.Ne4 dxe5 10.Bg5 f6 11.dxe5 fxg5 12.Nxg5 Nd5 13.Qh5+ Kd8 14.Nxe6+ Bxe6 15.Bxd5 Bxd5",
     "advanced", "Provocative - invites White to overextend."),
]

qgd = [
    ("Queen's Gambit Declined: Orthodox", "D63", "1.d4 d5",
     "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 Nbd7 7.Rc1 c6 8.Bd3 dxc4 9.Bxc4 Nd5 10.Bxe7 Qxe7 11.O-O Nxc3 12.Rxc3 e5 13.dxe5 Nxe5 14.Nxe5 Qxe5 15.f4 Qf6 16.Bd3 Bd7",
     "advanced", "Classic setup deeply analyzed over centuries."),

    ("Queen's Gambit Accepted", "D27", "1.d4 d5",
     "1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5 6.O-O a6 7.dxc5 Bxc5 8.Qxd8+ Kxd8 9.Be2 Nbd7 10.Nbd2 b5 11.Nb3 Bb6 12.a4 bxa4 13.Rxa4 Bb7 14.Bd2 Ke7 15.Rfa1 Rhb8",
     "intermediate", "Takes the pawn, plans to give it back for activity."),

    ("Slav Defense: Main Line", "D19", "1.d4 d5",
     "1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 dxc4 5.a4 Bf5 6.e3 e6 7.Bxc4 Bb4 8.O-O O-O 9.Qe2 Nbd7 10.e4 Bg6 11.Bd3 Bh5 12.e5 Nd5 13.Nxd5 cxd5 14.Qe3 Re8 15.Ne1 Bg6 16.Bxg6 hxg6",
     "intermediate", "Guards d5 while keeping the bishop free."),

    ("Semi-Slav: Meran Variation", "D47", "1.d4 d5",
     "1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 c4 12.Bc2 Qc7 13.dxe6 fxe6 14.Nd4 Nc5 15.Be3 e5 16.Nf5 g6",
     "advanced", "Complex, one of the deepest opening systems."),
]

london = [
    ("London System", "D02", "1.d4 d5",
     "1.d4 d5 2.Nf3 Nf6 3.Bf4 c5 4.e3 Nc6 5.Nbd2 e6 6.c3 Bd6 7.Bg3 O-O 8.Bd3 b6 9.Ne5 Bb7 10.Qf3 Bxe5 11.dxe5 Nd7 12.Bh4 Qe7 13.Qh3 f5 14.exf6 Nxf6 15.O-O e5 16.Bg3 e4",
     "beginner", "Universal system - easy to learn, hard to refute."),
]

catalan = [
    ("Catalan: Open Defense", "E04", "1.d4 d5",
     "1.d4 d5 2.c4 e6 3.g3 Nf6 4.Bg2 dxc4 5.Nf3 Be7 6.O-O O-O 7.Qc2 a6 8.a4 Bd7 9.Qxc4 Bc6 10.Bf4 a5 11.Nc3 Na6 12.Ne5 Bxg2 13.Kxg2 Nd5 14.Nxd5 exd5 15.Qb5 Nb4 16.Rac1 c6",
     "advanced", "Powerful fianchetto system at the highest levels."),
]

indian = [
    ("King's Indian: Classical Main Line", "E99", "Indian",
     "1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 9.Ne1 Nd7 10.Nd3 f5 11.f3 f4 12.Bd2 g5 13.Rc1 Nf6 14.c5 Ng6 15.cxd6 cxd6 16.Nb5 Rf7",
     "advanced", "The main battleground - both sides attack."),

    ("KID: Samisch", "E81", "Indian",
     "1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 O-O 6.Be3 e5 7.d5 Nh5 8.Qd2 f5 9.O-O-O Nd7 10.Bd3 Ndf6 11.Nge2 f4 12.Bf2 g5 13.Kb1 Rf7 14.Rc1 Bf8 15.c5 Rg7 16.cxd6 cxd6",
     "advanced", "White builds a fortress - sharp play."),

    ("Nimzo-Indian: Rubinstein", "E46", "Indian",
     "1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.e3 O-O 5.Nge2 d5 6.a3 Be7 7.cxd5 exd5 8.Ng3 c6 9.Bd3 Nbd7 10.O-O Re8 11.f3 Nf8 12.Qc2 Bd6 13.Bd2 Ng6 14.Rae1 Be6 15.e4 dxe4 16.fxe4 Bc7",
     "advanced", "Elite defense, controlling e4 after bishop retreat."),

    ("Nimzo-Indian: Classical", "E32", "Indian",
     "1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.Qc2 O-O 5.a3 Bxc3+ 6.Qxc3 b6 7.Bg5 Bb7 8.f3 h6 9.Bh4 d5 10.e3 Nbd7 11.cxd5 Nxd5 12.Qc2 c5 13.dxc5 bxc5 14.Bd3 Qb6 15.Ne2 Rfd8 16.O-O e5",
     "master", "Sharp theoretical battles at the highest level."),

    ("Queen's Indian Defense", "E15", "Indian",
     "1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.g3 Ba6 5.b3 Bb4+ 6.Bd2 Be7 7.Nc3 O-O 8.Bg2 c6 9.e4 d5 10.e5 Ne4 11.O-O Nxc3 12.Bxc3 Nd7 13.Re1 Rc8 14.Qe2 Bb7 15.Rad1 c5 16.dxc5 bxc5",
     "advanced", "Solid fianchetto controlling key light squares."),

    ("Grunfeld: Exchange Variation", "D85", "Indian",
     "1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7 7.Nf3 c5 8.Be3 Qa5 9.Qd2 O-O 10.Rc1 Rd8 11.d5 e6 12.Bg5 f6 13.Bh4 exd5 14.exd5 Bf5 15.Be2 Na6 16.O-O Nc7",
     "master", "Critical test - White seizes center, Black counterattacks."),

    ("Modern Benoni: Main Line", "A65", "Indian",
     "1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.e4 g6 7.Nf3 Bg7 8.Be2 O-O 9.O-O Re8 10.Nd2 Na6 11.f3 Nc7 12.a4 b6 13.Nc4 Ba6 14.Bf4 Bxc4 15.Bxc4 Nfe8 16.Qd3 Rb8",
     "advanced", "Sharp pawn structure - timing is critical."),
]

dutch = [
    ("Dutch: Stonewall", "A80", "Other 1.d4",
     "1.d4 f5 2.c4 Nf6 3.g3 e6 4.Bg2 d5 5.Nf3 Bd6 6.O-O c6 7.b3 Qe7 8.Bb2 b6 9.Ne5 Bb7 10.Nd2 Nbd7 11.Ndf3 Ne4 12.Qd3 O-O 13.Nxd7 Qxd7 14.Ne5 Qe7 15.Nd3 a5 16.Rae1 g5",
     "intermediate", "Fortress of pawns - solid and reliable."),

    ("Dutch: Leningrad", "A89", "Other 1.d4",
     "1.d4 f5 2.c4 Nf6 3.g3 g6 4.Bg2 Bg7 5.Nf3 O-O 6.O-O d6 7.Nc3 c6 8.d5 e5 9.dxe6 Bxe6 10.Qd3 Na6 11.Ng5 Bc8 12.b3 Nc7 13.Bb2 d5 14.cxd5 Ncxd5 15.Nxd5 Nxd5 16.Rac1 Qe7",
     "advanced", "KID-like fianchetto structure."),
]

flank = [
    ("English: Symmetrical Main Line", "A36", "Flank",
     "1.c4 c5 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.Nf3 Nf6 6.O-O O-O 7.d3 d6 8.a3 a6 9.Rb1 Rb8 10.b4 cxb4 11.axb4 b5 12.cxb5 axb5 13.Bd2 Bd7 14.Qc1 Nd4 15.Nxd4 Bxd4",
     "intermediate", "Mirror play with subtle differences."),

    ("English: Reversed Sicilian", "A29", "Flank",
     "1.c4 e5 2.Nc3 Nf6 3.Nf3 Nc6 4.g3 d5 5.cxd5 Nxd5 6.Bg2 Nb6 7.O-O Be7 8.d3 O-O 9.a3 Be6 10.b4 a5 11.b5 Nd4 12.Nxd4 exd4 13.Ne4 d5 14.Nc5 Bxc5 15.bxc6 bxc6 16.Qa4 Qd6",
     "intermediate", "Sicilian with an extra tempo for White."),

    ("Reti: King's Indian Attack", "A07", "Flank",
     "1.Nf3 d5 2.g3 Nf6 3.Bg2 e6 4.O-O Be7 5.d3 O-O 6.Nbd2 c5 7.e4 Nc6 8.Re1 b5 9.e5 Nd7 10.Nf1 a5 11.h4 a4 12.Bf4 Ba6 13.N1h2 Qb6 14.Ng4 Rfd8 15.Qe2 b4 16.a3 bxa3",
     "intermediate", "Bobby Fischer's go-to system - flexible and dangerous."),

    ("Bird's Opening: From Gambit", "A02", "Flank",
     "1.f4 e5 2.fxe5 d6 3.exd6 Bxd6 4.Nf3 Nf6 5.d4 O-O 6.Bg5 h6 7.Bh4 Re8+ 8.Be2 Nc6 9.c3 Bf4 10.O-O Ne4 11.Bg3 Bxg3 12.hxg3 Qd6 13.Nbd2 Nxd2 14.Qxd2 Bg4 15.Rae1 Rxe2",
     "intermediate", "Offbeat gambit with sharp tactical chances."),
]

all_openings = openings + ruy_lopez + scotch + kings_gambit + petrov + vienna + philidor

# Build sections with comments
sections = [
    (None, all_openings),
]

# Write all openings
def fmt(o):
    name, eco, cat, moves, diff, desc = o
    return '  {{ name: "{}", eco: "{}", category: "{}", moves: "{}", difficulty: "{}", desc: "{}" }},'.format(
        name, eco, cat, moves, diff, desc)

# Italian + misc 1.e4 e5
for o in openings:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Ruy Lopez --')
for o in ruy_lopez:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Scotch Game --')
for o in scotch:
    lines.append(fmt(o))

lines.append('')
lines.append("  // -- King's Gambit --")
for o in kings_gambit:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Petrov Defense --')
for o in petrov:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Vienna Game --')
for o in vienna:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Philidor --')
for o in philidor:
    lines.append(fmt(o))

lines.append('')
lines.append('  // == SICILIAN ==')
for o in sicilian:
    lines.append(fmt(o))

lines.append('')
lines.append('  // == FRENCH ==')
for o in french:
    lines.append(fmt(o))

lines.append('')
lines.append('  // == CARO-KANN ==')
for o in caro_kann:
    lines.append(fmt(o))

lines.append('')
lines.append('  // == PIRC / MODERN / SCANDI ==')
for o in other_e4:
    lines.append(fmt(o))

lines.append('')
lines.append("  // === QUEEN'S PAWN (1.d4) ===")
lines.append("  // -- Queen's Gambit --")
for o in qgd:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- London System --')
for o in london:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Catalan --')
for o in catalan:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Indian Defenses --')
for o in indian:
    lines.append(fmt(o))

lines.append('')
lines.append('  // -- Dutch --')
for o in dutch:
    lines.append(fmt(o))

lines.append('')
lines.append('  // === FLANK OPENINGS ===')
for o in flank:
    lines.append(fmt(o))

lines.append('];')
lines.append('')

# Helper functions
lines.append('// Group openings by category')
lines.append('function getOpeningsByCategory() {')
lines.append('  const categories = {};')
lines.append('  for (const opening of OPENINGS_DB) {')
lines.append('    if (!categories[opening.category]) {')
lines.append('      categories[opening.category] = [];')
lines.append('    }')
lines.append('    categories[opening.category].push(opening);')
lines.append('  }')
lines.append('  return categories;')
lines.append('}')
lines.append('')
lines.append('// Parse move string into array of individual moves')
lines.append('function parseMoves(moveString) {')
lines.append('  return moveString')
lines.append("    .replace(/\\d+\\./g, '')       // remove move numbers")
lines.append("    .split(/\\s+/)                 // split by whitespace")
lines.append('    .filter(m => m.length > 0);   // remove empty strings')
lines.append('}')
lines.append('')
lines.append('/**')
lines.append(' * Get suggested openings based on rating level.')
lines.append(' */')
lines.append('function getSuggestionsForRating(rating) {')
lines.append('  let levels;')
lines.append('  let label;')
lines.append('  if (rating < 800) {')
lines.append("    levels = ['beginner'];")
lines.append("    label = 'Beginner (under 800)';")
lines.append('  } else if (rating < 1200) {')
lines.append("    levels = ['beginner', 'intermediate'];")
lines.append("    label = 'Developing (800-1200)';")
lines.append('  } else if (rating < 1600) {')
lines.append("    levels = ['intermediate'];")
lines.append("    label = 'Intermediate (1200-1600)';")
lines.append('  } else if (rating < 2000) {')
lines.append("    levels = ['intermediate', 'advanced'];")
lines.append("    label = 'Advanced (1600-2000)';")
lines.append('  } else {')
lines.append("    levels = ['advanced', 'master'];")
lines.append("    label = 'Expert/Master (2000+)';")
lines.append('  }')
lines.append('')
lines.append('  const forWhite = OPENINGS_DB.filter(o =>')
lines.append("    levels.includes(o.difficulty) && (o.category.startsWith('1.e4') || o.category.startsWith('1.d4') || o.category === 'Flank')")
lines.append('  );')
lines.append('  const forBlack = OPENINGS_DB.filter(o =>')
lines.append("    levels.includes(o.difficulty) && (o.category.includes('Sicilian') || o.category.includes('French') ||")
lines.append("    o.category.includes('Caro') || o.category.includes('Indian') || o.category.includes('Other'))")
lines.append('  );')
lines.append('')
lines.append('  return { label, levels, forWhite, forBlack };')
lines.append('}')
lines.append('')

output = '\n'.join(lines)

filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'openings-db.js')
with open(filepath, 'w', encoding='utf-8') as f:
    f.write(output)

print(f'Written {len(lines)} lines to {filepath}')
