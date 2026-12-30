Module[{check, show, cases, wire, parity, range, monitored},
 check[ok_, sign_, match_] := ok && sign && match;
 show[x_, y_, a_, b_, c_, d_, s_, p_] :=
  {x && a && y && b && s, x && c && y && d && p};
 cases = Table[Apply[show, ReplacePart[ConstantArray[True, 8], i -> False]], {i, 8}];
 wire[n_, ov_, k_] := With[{r = BitClear[Mod[n, 256], k]},
   check[True, BitGet[r, 7] == Boole[n < 0],
    EvenQ[DigitCount[r, 2, 1] + ov + Mod[DigitCount[Mod[n, 256], 2, 1] + ov, 2]]]];
 parity = Table[wire[3, 0, k], {k, 0, 7}];
 range[v_] := Xor[v < 1.05, v > 1.70];
 monitored = Table[Apply[show, ReplacePart[ConstantArray[True, 8],
   i -> And @@ (range /@ ReplacePart[ConstantArray[0, 19], j -> 5*10/36.1])]],
   {i, 8}, {j, 19}];
 {cases, parity, show[True, True, First[parity], True, True, True, True, True],
  Counts[Flatten[monitored, 1]], monitored[[3, 3]]}
]
