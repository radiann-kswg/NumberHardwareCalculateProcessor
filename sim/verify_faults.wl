Module[{check, show, cases, wire, parity},
 check[ok_, sign_, match_] := ok && sign && match;
 show[x_, y_, a_, b_, c_, d_, s_, p_] :=
  {x && a && y && b && s, x && c && y && d && p};
 cases = Table[Apply[show, ReplacePart[ConstantArray[True, 8], i -> False]], {i, 8}];
 wire[n_, ov_, k_] := With[{r = BitClear[Mod[n, 256], k]},
   check[True, BitGet[r, 7] == Boole[n < 0],
    EvenQ[DigitCount[r, 2, 1] + ov + Mod[DigitCount[Mod[n, 256], 2, 1] + ov, 2]]]];
 parity = Table[wire[3, 0, k], {k, 0, 7}];
 {cases, parity, show[True, True, First[parity], True, True, True, True, True]}
]
