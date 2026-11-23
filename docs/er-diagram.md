# ER図

[要件定義書](requirements.md) の詳細ドキュメント。データ同士の関係を表す。「1」は1つ、「多」は複数を意味する。

## 1. ER図

VSCode のプレビューや GitHub では、下の図が自動で描画される。

```mermaid
erDiagram
    Board ||--o{ List : "持つ"
    Board ||--o{ Label : "定義する"
    List  ||--o{ Card : "持つ"
    Card  }o--o{ Label : "付ける"

    Board {
        string id
        string title
    }
    List {
        string id
        string title
        number order
    }
    Card {
        string id
        string title
        string description
        string dueDate
        string[] labelIds
        number order
    }
    Label {
        string id
        string name
        string color
    }
```

## 2. 関係の説明

| 関係 | 意味 |
| --- | --- |
| Board 1 ― 多 List | 1つのボードに、複数のリストがある |
| List 1 ― 多 Card | 1つのリストに、複数のカードがある |
| Board 1 ― 多 Label | ラベルはボードごとに定義する |
| Card 多 ― 多 Label | 1枚のカードに複数のラベルを付けられ、1つのラベルを複数のカードに付けられる（Card の labelIds で保持） |

※ 第1段階・第2段階ではボードは1つだけ。複数ボード（F-14）は将来機能。

## 関連ドキュメント

- 各項目の型・制約・保存形式：[データ設計](data-design.md)
