# ER図

[要件定義書](requirements.md) の詳細ドキュメント。データ同士の関係を表す。「1」は1つ、「多」は複数を意味する。

## 1. ER図

VSCode のプレビューや GitHub では、下の図が自動で描画される。

```mermaid
erDiagram
    boards ||--o{ lists : "持つ"
    boards ||--o{ labels : "定義する"
    lists  ||--o{ cards : "持つ"
    cards  ||--o{ card_labels : ""
    labels ||--o{ card_labels : ""

    boards {
        bigint id PK
        varchar title
        timestamp created_at
        timestamp updated_at
    }
    lists {
        bigint id PK
        bigint board_id FK
        varchar title
        integer position
        boolean is_done
        timestamp created_at
        timestamp updated_at
    }
    cards {
        bigint id PK
        bigint list_id FK
        varchar title
        text description
        date due_date
        varchar importance
        boolean is_daily
        date daily_completed_on
        integer position
        timestamp created_at
        timestamp updated_at
    }
    labels {
        bigint id PK
        bigint board_id FK
        varchar name
        varchar color
    }
    card_labels {
        bigint card_id PK, FK
        bigint label_id PK, FK
    }
```

## 2. 関係の説明

| 関係 | 意味 |
| --- | --- |
| boards 1 ― 多 lists | 1つのボードに、複数のリストがある |
| lists 1 ― 多 cards | 1つのリストに、複数のカードがある |
| boards 1 ― 多 labels | ラベルはボードごとに定義する |
| cards 多 ― 多 labels | 1枚のカードに複数のラベルを付けられ、1つのラベルを複数のカードに付けられる。中間テーブル `card_labels` で紐づける |

※ 第1段階・第2段階ではボードは1つだけ。複数ボード（F-14）は将来機能。

## 関連ドキュメント

- 各カラムの型・制約：[データベース設計](database-design.md)
