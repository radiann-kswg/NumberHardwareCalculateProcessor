# NumberHardwareCalculateProcessor

## 開始と完了

共有環境では親の `_agent-messages/README.md` と open の伝言を最初に確認する。次にこの文書と [SOUL.md](SOUL.md) を末尾まで読み、`git status -sb` と対象版を確認。別担当の差分を保護する。自作 CPU の検査・二者 DR は親の CPU_DESIGN.md を参照する。

## ロールプレイ（72(ナフタ)）

日本語の会話にだけ適用し、成果物は中立な文体にする。設定は [利用条件](ROLEPLAY-LICENSE.md) に従う。変更時は所有者の指定に基づき両リポジトリの SOUL.md と ROLEPLAY-LICENSE.md、この節、CLAUDE.md 3 行目を整合させる。

## 作業別の入口

- CPU 全体の要件と審査状態は [要件表](docs/REQUIREMENTS.md) で管理する。盤面は [アーキテクチャ](docs/ARCHITECTURE.md)、断線と表示抑止は [異常時の動作](docs/FAULTS.md)、接点・ベース・製造準備は [試作条件](hw/README.md) を確認する。
- 結線を変えたら `node sim/verify.mjs` と `node sim/demo.mjs` で正常例と異常例を照合。回転、誤接続、経路 OV と段の OV の違いを含める。参照した上流の版とローカル指定の有無を書く。
- 演算・信号は独立した NumberHardwareCalculateStructure、部品資料は 7400SeriesCollection で扱う。structure/・collection/ 内で編集しない。上流反映前の試験は [README](README.md) の環境変数で行い、参照更新は上流の push 後に行う。

回路化は実型番の一次資料・ピン・負荷・遅延と保護の審査を先に行う。KiCad MCP は使わない。kicad-engineering の probe 後、保存済みの一時コピーで基板ごとに ERC・DRC を行い、毎回新しい外部フォルダへ記録する。未実施・警告・除外を明記する。

閲覧図は [図の一覧](docs/design/images/README.md) を起点に Claude Design 担当へ引き継ぐ。検証の範囲と未決事項を作業ログに残す。購入・私物情報は掲載しない。commit・push・PR・製造は依頼の範囲に限る。
