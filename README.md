# ez-ai-writer

給完全沒用過 AI 助理的人：下載一個資料夾、打一句「開始」，AI 會一步一步帶你寫出能直接貼上的文章，順便學會用 AI 管理自己的專案。

**說明網頁：https://b45526.github.io/ez-ai-writer/**

## 怎麼開始

1. 安裝 [OpenCode](https://opencode.ai/download) 桌面版（免費）。
2. 下載這個專案（[ZIP](https://github.com/b45526/ez-ai-writer/archive/refs/heads/main.zip)），解壓縮後找到 `ez_ai_writer` 資料夾。
3. 打開 OpenCode，把 `ez_ai_writer` 資料夾拖進去，模型選 Free 裡任一個，輸入：`開始`

## 專案結構

| 路徑 | 說明 |
|---|---|
| `ez_ai_writer/` | 使用者的寫作資料夾（AGENTS.md、技能、工具箱、範例文章） |
| `ez_ai_writer/工具箱/完稿.js` | 把完稿.html 裡的 Markdown 變成可複製的頁面，含版本紀錄 |
| `docs/` | GitHub Pages 說明網頁與線上範例 |

## 授權

MIT，見 [LICENSE](LICENSE)。
