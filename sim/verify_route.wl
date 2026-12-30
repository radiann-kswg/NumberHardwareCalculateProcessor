Module[{xy, steps, walk, path, pairs, check, orientations},
 xy = <|"A2"->{1,2},"B2"->{2,2},"D1"->{4,1},"C1"->{3,1},"B1"->{2,1},"C2"->{3,2},"C3"->{3,3},"D3"->{4,3}|>;
 steps = {{0,-1},{1,0},{0,1},{-1,0}};
 walk[ids_] := Differences[Lookup[xy, ids]];
 path = walk[{"D1","C1","B1","B2","C2","C3","D3"}];
 pairs = {{"D1","C1","B1"},{"C1","B1","B2"},{"B2","C2","C3"},{"C2","C3","D3"}};
 check[{src_,at_,dst_}] := Det[walk[{src,at,dst}]];
 orientations = Flatten[Table[Det[{steps[[i]],steps[[Mod[i-1+t,4]+1]]}],{i,1,4},{t,{-1,0,1}}]];
 {path, Map[check,pairs],orientations,Mod[100+50+128,256]-128}
]
