# データ設計

[要件定義書](requirements.md) の詳細ドキュメント。

このアプリはサーバー・データベースを使わない。データは JSON 形式で、ブラウザの localStorage に保存する。データ同士の関係は[ER図](er-diagram.md)を参照。

## 1. データ構造

```
Board
└─ List (id, title, order)
   └─ Card (id, title, description, dueDate, labelIds, order)
Label (id, name, color)
```

## 2. 共通ルール

- 識別子（id）は一意な文字列とする。
- 並び順（order）で表示順を管理する。
- 保存形式は JSON とし、localStorage に保存する。

## 3. 項目定義

### 3.1 Board

| 項目 | 内容 | 備考 |
| --- | --- | --- |
| id | ボードの識別子 | 一意な文字列 |
| title | ボードのタイトル | |

### 3.2 List

| 項目 | 内容 | 備考 |
| --- | --- | --- |
| id | リストの識別子 | 一意な文字列 |
| title | リストのタイトル | |
| order | 表示順 | |

### 3.3 Card

| 項目 | 内容 | 備考 |
| --- | --- | --- |
| id | カードの識別子 | 一意な文字列 |
| title | カードのタイトル | |
| description | 説明文 | 第2段階（F-09） |
| dueDate | 期限日 | 第2段階（F-10）。未設定の場合は空 |
| labelIds | 付けているラベルの id の配列 | 第2段階（F-12） |
| order | リスト内での表示順 | |

### 3.4 Label

| 項目 | 内容 | 備考 |
| --- | --- | --- |
| id | ラベルの識別子 | 一意な文字列 |
| name | ラベル名 | |
| color | 表示色 | |

## 4. 未確定事項

次の点は、技術スタックの確定後・実装時に決める。

- localStorage のキー名
- 日付（dueDate）の保存形式
- 保存する JSON 全体の形（ネスト構造にするか、リストとカードを別配列にするか）

## 関連ドキュメント

- データを操作する機能：[機能要件](functional-requirements.md)
- 保存に関する制約（データ消失など）：[非機能要件](non-functional-requirements.md)
