-- 第1段階のテーブル（docs/database-design.md）

CREATE TABLE boards (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title      VARCHAR(100) NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lists (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    board_id   BIGINT       NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    title      VARCHAR(100) NOT NULL,
    position   INTEGER      NOT NULL,
    is_done    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lists_board_id ON lists (board_id);

-- 「完了」リストはボード内で1つだけ
CREATE UNIQUE INDEX uq_lists_board_done ON lists (board_id) WHERE is_done;

CREATE TABLE cards (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    list_id    BIGINT       NOT NULL REFERENCES lists (id) ON DELETE CASCADE,
    title      VARCHAR(200) NOT NULL,
    position   INTEGER      NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cards_list_id ON cards (list_id);
