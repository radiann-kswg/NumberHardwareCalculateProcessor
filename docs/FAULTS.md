# NumHwCP8x2 の断線検査と表示抑止

盤面の配置が正しくても、接点が 1 本切れると別の値が演算器へ届く。たとえば定数 3 が 2 に変わると、3＋5 の表示が 7 になり得る。段階 1 では各入力で P・OK・符号拡張を調べ、誤った値を使う経路の数値表示を消す。

[単線断線の図](https://github.com/radiann-kswg/NumberHardwareCalculateStructure/blob/8d9ce0402b81a2794dea869aaa9a304a99ea30e9/docs/design/images/open-wire-check.png) ・ [受信回路の論理と点検用の語](https://github.com/radiann-kswg/NumberHardwareCalculateStructure/blob/8d9ce0402b81a2794dea869aaa9a304a99ea30e9/docs/PORT.md)

## 実演

リポジトリのルートで `git submodule update --init -- structure` を実行する。`--open` の後に受け側のマスと入力名、信号名、盤面を指定する。たとえば B2.A は B2 の入力 A。指定できるのは D0〜D15、OV、P、OK から 1 本。

```powershell
node sim/demo.mjs examples/board-add.json
node sim/demo.mjs --open B2.A D0 examples/board-add.json
node sim/demo.mjs --open B2.A D2 examples/board-add.json
node sim/demo.mjs --open B1.B D0 examples/board-pair.json
node sim/demo.mjs --open B2.A D0 examples/board-pair.json
node sim/demo.mjs --open C2.A OV examples/board-route.json
```

| 盤面 | 断線 | 表示結果 | 理由 |
|---|---|---|---|
| 4 枚 | なし | C2 に 8 | 正常 |
| 4 枚 | B2.A の D0 | C2 は ERR | 3 が 2 に変化。加算器が入力を拒否 |
| 4 枚 | B2.A の D2 | C2 に 8 | 元から 0。電気的な導通は証明できない |
| 並列 | B1.B の D0 | A1 は ERR、D2 に 15 | 分配後の和の経路だけで異常 |
| 並列 | B2.A の D0 | A1・D2 とも ERR | 分配前の共通入力に異常 |
| 引き回し | C2.A の OV | D3 は ERR | 数値が −106 のままでも、経路 OV が消えると検査に失敗 |

正常な表示は終了コード 0。構成・引数の誤りは 1。受信エラーは 2 で、該当するユニットに `ERR (blank)` を示す。未検出の断線でも値が変わらなければ 0 になる。

## 検査の境界

1. [配置](../sim/board.mjs) が出力と入力の向きを調べる。空き端子、衝突、閉路など構成自体の誤りは盤面全体を拒否する。
2. [計算](../sim/patch.mjs) は有効な結線を 1 本ずつ送信、断線の注入、受信の順に扱う。演算に入る前と表示器の入力端でも検査する。送信の P を先に生成するため、受け側の変化を再計算で隠さない。
3. 不良入力を受けたユニットは OK=0 を下流へ伝える。数値 0 や前の値は表示しない。SPLIT の出力後は受け側ごとに独立判定する。両出力とも接続が必要。
4. このモデルは配線タイルも各辺で検査する能動案。受動配線なら途中検査点は存在せず、次の能動入力で一括して検査する。故障位置の特定や通電直後の動作は対象外。

## 同じ値のまま切れる線を監視する

並列の盤で 3 を分配し、加算器の B 入力だけ D2 を切る。3 の D2 はもともと 0 なので片引きでは和も積も表示される。先頭に `--window` を付けると全入力を [窓比較案](https://github.com/radiann-kswg/NumberHardwareCalculateStructure/blob/8d9ce0402b81a2794dea869aaa9a304a99ea30e9/docs/WINDOW.md) に切り替える。受信端が中間電位に落ち着けば、パリティが合っていても信号を無効にする。

![1 線で試験、全線への採否は未決。3 の D2 が切れたとき、段階 1 の P・OK は 8 と 15 を出す。窓比較は分配後なら和だけ、分配前なら和と積の両方を消す](design/images/window-board.png)

```powershell
node sim/demo.mjs --open B1.B D2 examples/board-pair.json
node sim/demo.mjs --window --open B1.B D2 examples/board-pair.json
node sim/demo.mjs --window --open B2.A D2 examples/board-pair.json
```

| 受信方式と場所 | A1（和） | D2（積） | 終了コード |
|---|---:|---:|---:|
| 片引き・分配後 | 8 | 15 | 0 |
| 窓比較・分配後 | ERR | 15 | 2 |
| 窓比較・分配前 | ERR | ERR | 2 |

従来の 2 語点検を周期的に行う案では、送信端すべてに試験語切替を置き、点検中は計算結果を隔離する必要がある。検出まで最大で次の該当語まで待ち、点検停止も別に監視する。窓比較は 26 極案の追加端子や試験周期が不要。N2 で決めた範囲は [1 線での試験](../hw/README.md#窓比較案の評価順) まで。`--window` は全線に広げた場合を比べるシミュレーション。全線への採否は未決。

5 盤面の同じ 532 件で、片引きの無変化 216 件も含めて全件で故障入力とその下流だけを無効化。正常時は全ユニットが従来方式と一致した。[Wolfram](../sim/verify_faults.wl) で並列盤の窓判定だけを独立に調べると、両方を消す 38 件、和だけ 57 件、積だけ 57 件。対象は整定後の持続断。画面に反映するまでの時間や瞬断の記憶は含まない。

## 方式の比較と確認結果

- 符号拡張だけでは下位の誤値 896 件を見逃す（256 語 × 数値線 16 本）。接続の有無だけを別線で知らせても、D0 だけの断線は通る。
- P と OK を使う案は既存の 16 bit 表現を保つ。経路 OV の 2 状態も含めた 9,728 件で誤値・誤 OV の受理は 0 件。無変化の 4,608 件には点検用の語を別途使う。2 本断線では 87,552 件中 4,608 件を見逃す。
- 上位 8 本に下位 8 本の反転を出して両側を L に引く案では、各対の両方が 0 になった異常を識別できる。符号拡張との互換性を失い、OV の保護も別に必要。今回は比較に留める。

[結合試験](../sim/verify_faults.mjs) は 5 盤面の 28 接続 × 19 線で 532 件を注入。316 件で不良入力から到達するユニットだけを無効化し、216 件は信号が変化しない。[Wolfram](../sim/verify_faults.wl) は並列盤面の 8 接続について、上流 2 本、和側入力 2 本、積側入力 2 本、和と積の表示直前の順に各接続を無効化し、両表示の許可を独立に計算する。
