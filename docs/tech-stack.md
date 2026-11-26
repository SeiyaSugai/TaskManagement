# 技術スタック

[要件定義書](requirements.md) の詳細ドキュメント。

バックエンドは Java + Spring Boot、フロントエンドは React、データベースは PostgreSQL を使う。Next.js は今回は対象外とする。

## 1. 全体構成

```
+------------------+   HTTP (JSON)   +--------------------+   JDBC   +--------------+
|  ブラウザ        | --------------> |  バックエンド      | -------> |  PostgreSQL  |
|  React (SPA)     | <-------------- |  Spring Boot (API) | <------- |              |
+------------------+                 +--------------------+          +--------------+
   frontend/                            backend/
```

- フロントエンドは、画面の表示と操作だけを担当する（SPA）。
- バックエンドは、REST API として、データの取得・追加・更新・削除を担当する。
- データはすべて PostgreSQL に保存する。

## 2. 使用技術

### 2.1 バックエンド

| 区分 | 採用 | 理由 |
| --- | --- | --- |
| 言語 | Java 21（LTS） | 指定。Spring Boot 3 が対応する長期サポート版 |
| フレームワーク | Spring Boot 3.x | 指定 |
| 主な構成 | Spring Web / Validation / Data JPA | REST API、入力チェック、DBアクセスの標準構成 |
| ビルドツール | Maven | 標準的で情報が多い |
| DBアクセス | Spring Data JPA（Hibernate） | Spring Boot で最も標準的な方法 |
| DBマイグレーション | Flyway | テーブル定義をSQLファイルで版管理できる |
| API仕様書 | springdoc-openapi | コードからAPI仕様書（Swagger UI）を自動生成できる |
| テスト | JUnit 5 / Spring Boot Test / Testcontainers | 本物のPostgreSQLでテストできる |

### 2.2 フロントエンド

| 区分 | 採用 | 理由 |
| --- | --- | --- |
| 言語 | TypeScript | 型により、APIとのデータの食い違いを早く見つけられる |
| ライブラリ | React | 指定（Next.js は対象外） |
| ビルドツール | Vite | Next.js を使わない場合の標準的な選択。開発サーバーが速い |
| ドラッグ&ドロップ | dnd-kit | Reactで広く使われている。カードの並び替え・移動に使う |
| API通信・データ管理 | fetch + TanStack Query | サーバーのデータの取得・更新・再取得を簡潔に書ける |
| スタイル | CSS Modules | 追加の依存が少なく、コンポーネントごとにCSSを分けられる |
| テスト | Vitest / React Testing Library | Vite と相性が良い |

### 2.3 データベース

| 区分 | 採用 | 理由 |
| --- | --- | --- |
| DB | PostgreSQL 16 | 指定 |

テーブル定義は[データベース設計](database-design.md)を参照。

### 2.4 開発環境

| 区分 | 採用 | 備考 |
| --- | --- | --- |
| OS | Windows 11 | |
| エディタ | VSCode | Java 拡張機能パック、Spring Boot 拡張機能を使用 |
| DBの起動 | Docker Compose | PostgreSQL をコンテナで起動し、環境構築を簡単にする |
| バージョン管理 | Git / GitHub | |

## 3. 想定ディレクトリ構成

```
TaskManagement/
├─ backend/              Spring Boot（Maven）
│   ├─ src/main/java/    ソースコード
│   ├─ src/main/resources/
│   │   └─ db/migration/ Flyway のSQLファイル
│   └─ pom.xml
├─ frontend/             React + Vite
│   ├─ src/
│   └─ package.json
├─ docs/                 設計ドキュメント
├─ prototype/            画面イメージ確認用のモック（本実装では使わない）
└─ docker-compose.yml    開発用の PostgreSQL
```

## 4. 運用方針（ローカル環境・認証なし）

現段階では、作成者本人が自分のPCだけで使う。インターネットには公開しない。

| 項目 | 方針 |
| --- | --- |
| 実行場所 | 自分のPC（ローカル環境）。クラウドの公開先は使わない |
| 起動するもの | PostgreSQL（Docker Compose）、バックエンド（Spring Boot）、フロントエンド（Vite の開発サーバー、または `vite build` の成果物） |
| 利用方法 | PCで上記を起動し、ブラウザで `http://localhost:5173` などを開く |
| 認証 | なし（ログイン機能は作らない） |
| 外部からのアクセス遮断 | 認証がないため、バックエンドとDBは `localhost`（127.0.0.1）のみで待ち受け、同じネットワークの他の端末からつながらないようにする |
| データのバックアップ | `pg_dump` で手動または定期的に取得する（[非機能要件](non-functional-requirements.md)） |
| 日付をまたぐ処理 | PCの電源が切れている時間帯があるため、毎日カードのリセットは「深夜に自動実行」ではなく「データ取得時に、日付が変わっていれば実行」とする（[データベース設計](database-design.md)） |

## 5. 将来の検討事項

今は対象外とし、必要になった時点で検討する。

- **インターネットへの公開：** Spring Boot と PostgreSQL を動かせる場所が必要になる。Vercel や GitHub Pages は静的なページのみのため、バックエンドは動かせない。候補は Render、Railway、Fly.io など。
- **認証機能の追加：** 公開する場合は必須になる。公開より先に追加する。Spring Security の利用を想定する。
- **バージョン：** 各ライブラリの具体的なバージョンは、開発開始時に最新の安定版を確認して決める。

## 関連ドキュメント

- 性能・互換性・保守性の要件：[非機能要件](non-functional-requirements.md)
- テーブル定義：[データベース設計](database-design.md)
- データの関係：[ER図](er-diagram.md)
