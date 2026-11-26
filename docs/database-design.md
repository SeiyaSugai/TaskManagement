# データベース設計

[要件定義書](requirements.md) の詳細ドキュメント。

データは PostgreSQL に保存する。アプリは Spring Boot のAPI経由でDBを読み書きする（構成は[技術スタック](tech-stack.md)を参照）。テーブル同士の関係は[ER図](er-diagram.md)を参照。

## 1. 共通ルール

- テーブル名・カラム名は小文字のスネークケース（例：`due_date`）とする。
- 主キー（`id`）は `BIGINT` の自動採番（`GENERATED ALWAYS AS IDENTITY`）とする。
- 親が削除されたら子も削除する（`ON DELETE CASCADE`）。リスト削除で中のカードも削除される（F-03）。
- 表示順は `position`（整数）で管理する。小さい順に左から（上から）並べる。
- テーブル定義は Flyway のSQLファイルで版管理する。

## 2. テーブル一覧

| テーブル | 内容 | 段階 |
| --- | --- | --- |
| boards | ボード | 第1段階（ボードは1つだけ。複数ボードは F-14） |
| lists | リスト | 第1段階 |
| cards | カード | 第1段階（説明文・期限日・重要度・毎日カードの項目は第2段階） |
| labels | ラベル | 第2段階 |
| card_labels | カードとラベルの紐づけ（中間テーブル） | 第2段階 |

## 3. テーブル定義

### 3.1 boards

| カラム | 型 | NULL | 備考 |
| --- | --- | --- | --- |
| id | BIGINT | 不可 | 主キー |
| title | VARCHAR(100) | 不可 | ボードのタイトル |
| created_at | TIMESTAMP | 不可 | 作成日時 |
| updated_at | TIMESTAMP | 不可 | 更新日時 |

### 3.2 lists

| カラム | 型 | NULL | 備考 |
| --- | --- | --- | --- |
| id | BIGINT | 不可 | 主キー |
| board_id | BIGINT | 不可 | 外部キー → boards.id（CASCADE） |
| title | VARCHAR(100) | 不可 | リストのタイトル |
| position | INTEGER | 不可 | 表示順 |
| is_done | BOOLEAN | 不可 | 「完了」リストかどうか。初期値は FALSE。毎日カード（F-19）の完了判定に使う。ボード内で TRUE にできるリストは1つだけ |
| created_at | TIMESTAMP | 不可 | 作成日時 |
| updated_at | TIMESTAMP | 不可 | 更新日時 |

### 3.3 cards

| カラム | 型 | NULL | 備考 |
| --- | --- | --- | --- |
| id | BIGINT | 不可 | 主キー |
| list_id | BIGINT | 不可 | 外部キー → lists.id（CASCADE）。リスト間の移動は、この値を変更する |
| title | VARCHAR(200) | 不可 | カードのタイトル |
| description | TEXT | 可 | 説明文（第2段階 F-09） |
| due_date | DATE | 可 | 期限日（第2段階 F-10）。未設定は NULL |
| importance | VARCHAR(4) | 不可 | 重要度（第2段階 F-18）。`NONE` / `LOW` / `MID` / `HIGH` のいずれか。初期値は `NONE`。CHECK 制約で他の値を禁止する |
| is_daily | BOOLEAN | 不可 | 毎日やるカードかどうか（第2段階 F-19）。初期値は FALSE |
| daily_completed_on | DATE | 可 | 毎日カードを「完了」にした日（F-19）。未完了は NULL。毎日カード以外では常に NULL |
| position | INTEGER | 不可 | リスト内での表示順 |
| created_at | TIMESTAMP | 不可 | 作成日時 |
| updated_at | TIMESTAMP | 不可 | 更新日時 |

### 3.4 labels

| カラム | 型 | NULL | 備考 |
| --- | --- | --- | --- |
| id | BIGINT | 不可 | 主キー |
| board_id | BIGINT | 不可 | 外部キー → boards.id（CASCADE）。ラベルはボードごとに定義する |
| name | VARCHAR(50) | 不可 | ラベル名 |
| color | VARCHAR(7) | 不可 | 表示色（例：`#c9372c`） |

### 3.5 card_labels

カードとラベルは多対多のため、中間テーブルで紐づける。

| カラム | 型 | NULL | 備考 |
| --- | --- | --- | --- |
| card_id | BIGINT | 不可 | 外部キー → cards.id（CASCADE） |
| label_id | BIGINT | 不可 | 外部キー → labels.id（CASCADE） |

主キーは（card_id, label_id）の複合キーとする。同じラベルを同じカードに二重に付けられない。

## 4. 毎日カードの処理（F-19）

| タイミング | 処理 |
| --- | --- |
| カードを `is_done = TRUE` のリストへ移したとき | `is_daily = TRUE` のカードなら、`daily_completed_on` に今日の日付を入れる |
| カードを `is_done = FALSE` のリストへ移したとき | `daily_completed_on` を NULL に戻す |
| ボードのデータを取得するとき | `is_done = TRUE` のリストにある、`is_daily = TRUE` かつ `daily_completed_on` が今日より前のカードを、先頭のリスト（`position` が最小のリスト）の末尾へ移し、`daily_completed_on` を NULL に戻す。取得結果にはリセット後の状態を返す |

- リセットを深夜の定時実行にしない理由は、PCの電源が切れている間に日付が変わっても、次に開いたときに必ず反映させるため（[技術スタック](tech-stack.md)）。
- 「完了」リストが存在しない（`is_done = TRUE` のリストがない）場合、リセットは行わない。
- 「先頭のリスト」が「完了」リストと同じ場合は、リセットしない。

## 5. 設計上のポイント

- **並べ替えの保存：** カードをドラッグで移動したときは、移動先リストのカードの `position` を振り直して保存する（F-07、F-08）。
- **履歴を持たない：** 削除は物理削除とし、ゴミ箱や論理削除は設けない。
- **インデックス：** `cards.list_id`、`lists.board_id` など外部キーのカラムに作成する。

## 6. 未確定事項

- `position` の振り方（連番を振り直す方式か、間隔を空けて振る方式か）は、実装時に決める。
- 「完了」リストの指定方法（リスト編集メニューで切り替える、など）は、画面設計で決める。初期データでは「完了」リストを `is_done = TRUE` で作る。
- 日付の判定に使うタイムゾーンは、PCの設定（日本時間）とする。
- 検索（F-13）を画面側で行うかAPIで行うかは、API設計で決める。

## 関連ドキュメント

- データを操作する機能：[機能要件](functional-requirements.md)
- バックアップ・データ保全：[非機能要件](non-functional-requirements.md)
