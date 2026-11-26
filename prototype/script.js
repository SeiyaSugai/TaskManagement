"use strict";

/* ========== データ ========== */

const LABELS = [
  { id: "red", name: "赤", color: "#c9372c" },
  { id: "blue", name: "青", color: "#0c66e4" },
  { id: "green", name: "緑", color: "#1f845a" },
  { id: "yellow", name: "黄", color: "#b38600" },
];

// 重要度（none は未設定）
const IMPORTANCE = [
  { id: "none", name: "なし" },
  { id: "low", name: "低" },
  { id: "mid", name: "中" },
  { id: "high", name: "高" },
];

let nextId = 100;
const newId = (prefix) => prefix + "-" + nextId++;

// 今日から n 日後の日付（yyyy-mm-dd）。期限切れ表示を確認しやすくするため相対日付にする
function dateFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateString(d);
}
// 「今日」。デモ用に dayOffset 日だけ進められる（実際のアプリでは常に現在日）
const DONE_LIST_TITLE = "完了"; // 毎日カードは、このタイトルのリストに入ると「本日完了」になる
let dayOffset = 0;
function today() {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d;
}
const todayString = () => toDateString(today());

function toDateString(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}

const state = {
  lists: [
    {
      id: "l-1", title: "未着手",
      cards: [
        { id: "c-1", title: "資料作成", description: "来週の打ち合わせ用の資料をまとめる", dueDate: dateFromToday(1), labelIds: ["red"], importance: "high", daily: false },
        { id: "c-2", title: "見積もり確認", description: "", dueDate: "", labelIds: [], importance: "mid", daily: false },
        { id: "c-5", title: "日報を書く", description: "毎日の作業内容を記録する", dueDate: "", labelIds: [], importance: "low", daily: true },
      ],
    },
    {
      id: "l-2", title: "進行中",
      cards: [
        { id: "c-3", title: "設計", description: "画面設計とデータ設計を進める", dueDate: dateFromToday(-4), labelIds: ["blue", "yellow"], importance: "mid", daily: false },
      ],
    },
    {
      id: "l-3", title: "完了",
      cards: [
        { id: "c-4", title: "買い物", description: "", dueDate: "", labelIds: [], importance: "none", daily: false },
      ],
    },
  ],
};

// 画面の一時的な状態
const ui = {
  search: "",
  menuListId: null,     // 「⋯」メニューを開いているリスト
  editingListId: null,  // タイトル編集中のリスト
  addingCardListId: null,
  addingList: false,
  openCardId: null,     // 詳細モーダルを開いているカード
  dragCardId: null,
};

/* ========== ヘルパー ========== */

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

function findCard(cardId) {
  for (const list of state.lists) {
    const card = list.cards.find((c) => c.id === cardId);
    if (card) return { list, card };
  }
  return null;
}

function matchesSearch(card) {
  const q = ui.search.trim().toLowerCase();
  if (!q) return true;
  return (card.title + " " + card.description).toLowerCase().includes(q);
}

const isOverdue = (card) => card.dueDate && card.dueDate < todayString();

// 毎日カードのリセット：前日までに「完了」へ移したカードを、先頭のリスト（未着手）へ戻す
function resetDailyCards() {
  const todayStr = todayString();
  const target = state.lists[0];
  for (const list of state.lists) {
    if (list.title !== DONE_LIST_TITLE) continue;
    for (const card of [...list.cards]) {
      if (!card.daily) continue;
      if (!card.completedDate) { card.completedDate = todayStr; continue; }
      if (card.completedDate < todayStr && target && target !== list) {
        list.cards.splice(list.cards.indexOf(card), 1);
        card.completedDate = "";
        target.cards.push(card);
      }
    }
  }
}

function formatDue(dateStr) {
  const [, m, d] = dateStr.split("-");
  return "期限 " + Number(m) + "/" + Number(d);
}

/* ========== 描画：ボード ========== */

const boardEl = document.getElementById("board");

function render() {
  resetDailyCards();
  document.getElementById("today-label").textContent = todayString();
  boardEl.replaceChildren();
  state.lists.forEach((list) => boardEl.append(renderList(list)));
  boardEl.append(renderAddList());

  // 追加・編集フォームにフォーカスを当てる
  const focusTarget = boardEl.querySelector("[data-autofocus]");
  if (focusTarget) { focusTarget.focus(); if (focusTarget.select) focusTarget.select(); }
}

function renderList(list) {
  const head = el("div", { class: "list-head" });

  if (ui.editingListId === list.id) {
    const input = el("input", { class: "list-title-input", type: "text", value: list.title, "data-autofocus": "" });
    const commit = () => {
      const t = input.value.trim();
      if (t) list.title = t;
      ui.editingListId = null;
      render();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") { ui.editingListId = null; render(); }
    });
    input.addEventListener("blur", commit);
    head.append(input);
  } else {
    head.append(el("h2", { class: "list-title", text: list.title }));
  }

  const menuBtn = el("button", {
    class: "icon-btn", "aria-label": "リストのメニュー", text: "⋯",
    onclick: (e) => {
      e.stopPropagation();
      ui.menuListId = ui.menuListId === list.id ? null : list.id;
      render();
    },
  });
  head.append(menuBtn);

  if (ui.menuListId === list.id) {
    head.append(el("div", { class: "menu" }, [
      el("button", { text: "タイトルを編集", onclick: () => { ui.menuListId = null; ui.editingListId = list.id; render(); } }),
      el("button", { class: "danger-text", text: "リストを削除", onclick: () => { ui.menuListId = null; render(); askDeleteList(list); } }),
    ]));
  }

  const cardsEl = el("div", { class: "cards", "data-list-id": list.id });
  list.cards.filter(matchesSearch).forEach((card) => cardsEl.append(renderCard(card)));
  setupDropZone(cardsEl, list);

  const listEl = el("section", { class: "list" }, [head, cardsEl]);

  if (ui.addingCardListId === list.id) {
    listEl.append(renderAddCardForm(list));
  } else {
    listEl.append(el("button", {
      class: "add-card-btn", text: "+ カード追加",
      onclick: () => { ui.addingCardListId = list.id; render(); },
    }));
  }
  return listEl;
}

function renderCard(card) {
  const node = el("div", { class: "card", draggable: "true", "data-card-id": card.id });

  if (card.labelIds.length) {
    node.append(el("div", { class: "card-labels" },
      card.labelIds.map((id) => {
        const label = LABELS.find((l) => l.id === id);
        return el("span", { class: "label-tag", title: label.name, style: "background:" + label.color });
      })));
  }
  node.append(el("div", { class: "card-title", text: card.title }));

  const meta = [];
  if (card.importance !== "none") {
    const imp = IMPORTANCE.find((i) => i.id === card.importance);
    meta.push(el("span", { class: "badge imp-" + card.importance, text: "重要度：" + imp.name }));
  }
  if (card.daily) {
    const doneToday = !!card.completedDate;
    meta.push(el("span", {
      class: "badge " + (doneToday ? "daily-done" : "daily"),
      text: doneToday ? "🔁 毎日（本日完了）" : "🔁 毎日",
    }));
  }
  if (card.dueDate) {
    const overdue = isOverdue(card);
    meta.push(el("span", { class: "due" + (overdue ? " overdue" : ""), text: formatDue(card.dueDate) + (overdue ? " ⚠" : "") }));
  }
  if (meta.length) node.append(el("div", { class: "card-meta" }, meta));

  node.addEventListener("click", () => openCardModal(card.id));
  node.addEventListener("dragstart", (e) => {
    ui.dragCardId = card.id;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", card.id);
    setTimeout(() => node.classList.add("dragging"), 0);
  });
  node.addEventListener("dragend", () => {
    ui.dragCardId = null;
    render();
  });
  return node;
}

function renderAddCardForm(list) {
  const textarea = el("textarea", { rows: "2", placeholder: "カードのタイトルを入力", "data-autofocus": "" });
  const submit = () => {
    const t = textarea.value.trim();
    if (t) {
      list.cards.push({ id: newId("c"), title: t, description: "", dueDate: "", labelIds: [], importance: "none", daily: false });
      render(); // フォームは開いたままにして続けて追加できるようにする
    }
  };
  textarea.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
    if (e.key === "Escape") { ui.addingCardListId = null; render(); }
  });
  return el("div", { class: "inline-form" }, [
    textarea,
    el("div", { class: "form-actions" }, [
      el("button", { class: "btn primary", text: "追加", onclick: submit }),
      el("button", { class: "btn", text: "キャンセル", onclick: () => { ui.addingCardListId = null; render(); } }),
    ]),
  ]);
}

function renderAddList() {
  if (!ui.addingList) {
    return el("button", { class: "add-list-btn", text: "+ リストを追加", onclick: () => { ui.addingList = true; render(); } });
  }
  const input = el("input", { type: "text", placeholder: "リストのタイトルを入力", "data-autofocus": "" });
  const submit = () => {
    const t = input.value.trim();
    if (t) {
      state.lists.push({ id: newId("l"), title: t, cards: [] });
      render();
    }
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
    if (e.key === "Escape") { ui.addingList = false; render(); }
  });
  return el("div", { class: "add-list-form" }, [
    input,
    el("div", { class: "form-actions" }, [
      el("button", { class: "btn primary", text: "追加", onclick: submit }),
      el("button", { class: "btn", text: "キャンセル", onclick: () => { ui.addingList = false; render(); } }),
    ]),
  ]);
}

/* ========== ドラッグ&ドロップ ========== */

const placeholder = el("div", { class: "drop-placeholder" });

function setupDropZone(cardsEl, list) {
  cardsEl.addEventListener("dragover", (e) => {
    if (!ui.dragCardId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    // マウス位置より下にある最初のカードの手前に、目印を差し込む
    const others = [...cardsEl.querySelectorAll(".card:not(.dragging)")];
    const after = others.find((c) => {
      const box = c.getBoundingClientRect();
      return e.clientY < box.top + box.height / 2;
    });
    if (after) cardsEl.insertBefore(placeholder, after);
    else cardsEl.append(placeholder);
  });

  cardsEl.addEventListener("drop", (e) => {
    if (!ui.dragCardId) return;
    e.preventDefault();

    // 目印より前にある（ドラッグ中以外の）カードの数 ＝ 挿入位置
    const siblings = [...cardsEl.children];
    const markerIndex = siblings.indexOf(placeholder);
    const visibleIdsBefore = siblings
      .slice(0, markerIndex)
      .filter((n) => n.classList.contains("card") && !n.classList.contains("dragging"))
      .map((n) => n.dataset.cardId);

    moveCard(ui.dragCardId, list, visibleIdsBefore);
    placeholder.remove();
  });

  cardsEl.addEventListener("dragleave", (e) => {
    if (!cardsEl.contains(e.relatedTarget)) placeholder.remove();
  });
}

// 目印の手前に表示されているカード（visibleIdsBefore）の、最後のカードの直後へ挿入する
function moveCard(cardId, toList, visibleIdsBefore) {
  const from = findCard(cardId);
  if (!from) return;
  from.list.cards.splice(from.list.cards.indexOf(from.card), 1);

  let index = 0;
  if (visibleIdsBefore.length) {
    const lastId = visibleIdsBefore[visibleIdsBefore.length - 1];
    index = toList.cards.findIndex((c) => c.id === lastId) + 1;
  }
  toList.cards.splice(index, 0, from.card);
  // 毎日カード：完了リストへ移したら完了日を記録し、それ以外へ移したら取り消す
  if (from.card.daily) from.card.completedDate = toList.title === DONE_LIST_TITLE ? todayString() : "";
  render();
}

/* ========== リスト削除の確認 ========== */

const confirmModal = document.getElementById("confirm-modal");
let pendingDeleteList = null;

function askDeleteList(list) {
  pendingDeleteList = list;
  const n = list.cards.length;
  document.getElementById("confirm-text").textContent =
    "リスト「" + list.title + "」を削除しますか？" + (n ? "（中の" + n + "枚のカードも削除されます）" : "");
  confirmModal.hidden = false;
}
function closeConfirm() { confirmModal.hidden = true; pendingDeleteList = null; }

document.getElementById("confirm-cancel").addEventListener("click", closeConfirm);
document.getElementById("confirm-ok").addEventListener("click", () => {
  if (pendingDeleteList) state.lists = state.lists.filter((l) => l !== pendingDeleteList);
  closeConfirm();
  render();
});
confirmModal.addEventListener("mousedown", (e) => { if (e.target === confirmModal) closeConfirm(); });

/* ========== カード詳細モーダル ========== */

const cardModal = document.getElementById("card-modal");
const mTitle = document.getElementById("m-title");
const mDesc = document.getElementById("m-desc");
const mDue = document.getElementById("m-due");
const mLabels = document.getElementById("m-labels");
const mImportance = document.getElementById("m-importance");
const mDaily = document.getElementById("m-daily");

function openCardModal(cardId) {
  const found = findCard(cardId);
  if (!found) return;
  ui.openCardId = cardId;
  mTitle.value = found.card.title;
  mDesc.value = found.card.description;
  mDue.value = found.card.dueDate;
  mDaily.checked = found.card.daily;
  renderImportancePicker(found.card);
  renderLabelPicker(found.card);
  cardModal.hidden = false;
  mTitle.focus();
}

function closeCardModal() {
  // タイトルが空になっていたら元に戻せないので、空のまま閉じた場合は「無題」にする
  const found = findCard(ui.openCardId);
  if (found && !found.card.title.trim()) found.card.title = "無題";
  ui.openCardId = null;
  cardModal.hidden = true;
  render();
}

function renderImportancePicker(card) {
  mImportance.replaceChildren(...IMPORTANCE.map((imp) =>
    el("button", {
      class: "seg-btn" + (card.importance === imp.id ? " on" : ""),
      text: imp.name,
      onclick: () => { card.importance = imp.id; renderImportancePicker(card); render(); },
    })));
}

function renderLabelPicker(card) {
  mLabels.replaceChildren(...LABELS.map((label) =>
    el("button", {
      class: "label-chip" + (card.labelIds.includes(label.id) ? " on" : ""),
      style: "background:" + label.color,
      text: label.name,
      onclick: () => {
        const i = card.labelIds.indexOf(label.id);
        if (i >= 0) card.labelIds.splice(i, 1);
        else card.labelIds.push(label.id);
        renderLabelPicker(card);
        render();
      },
    })));
}

// 入力するたびに、カードへ反映する
mTitle.addEventListener("input", () => { const f = findCard(ui.openCardId); if (f) { f.card.title = mTitle.value; render(); } });
mDesc.addEventListener("input", () => { const f = findCard(ui.openCardId); if (f) f.card.description = mDesc.value; });
mDaily.addEventListener("change", () => {
  const f = findCard(ui.openCardId);
  if (!f) return;
  f.card.daily = mDaily.checked;
  f.card.completedDate = "";
  render();
});

// デモ用：日付を1日進めて、毎日カードのリセットを確認する
document.getElementById("next-day").addEventListener("click", () => { dayOffset++; render(); });
mDue.addEventListener("input", () => { const f = findCard(ui.openCardId); if (f) { f.card.dueDate = mDue.value; render(); } });

document.getElementById("m-close").addEventListener("click", closeCardModal);
document.getElementById("m-close-x").addEventListener("click", closeCardModal);
cardModal.addEventListener("mousedown", (e) => { if (e.target === cardModal) closeCardModal(); });
document.getElementById("m-delete").addEventListener("click", () => {
  const found = findCard(ui.openCardId);
  if (found) found.list.cards.splice(found.list.cards.indexOf(found.card), 1);
  ui.openCardId = null;
  cardModal.hidden = true;
  render();
});

/* ========== その他 ========== */

document.getElementById("search").addEventListener("input", (e) => {
  ui.search = e.target.value;
  render();
});

// 「⋯」メニューの外をクリックしたら閉じる
document.addEventListener("click", () => {
  if (ui.menuListId) { ui.menuListId = null; render(); }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!confirmModal.hidden) closeConfirm();
  else if (!cardModal.hidden) closeCardModal();
});

render();

// 日付をまたいだら、開いたままでもリセットする
let lastDay = todayString();
setInterval(() => {
  if (todayString() !== lastDay) { lastDay = todayString(); render(); }
}, 60 * 1000);
