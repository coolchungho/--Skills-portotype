# 設計：LDCT 肺癌個管雛型

## 架構概覽

```mermaid
flowchart LR
  subgraph ui [prototypes_ldct_ui]
    WorkList[工作清單]
    CaseDetail[個案詳情]
    KPI[KPI儀表板]
  end
  subgraph mock [MSW]
    API["/api/*"]
  end
  ui --> API
```

## 領域模型

- **Case（個案）**：聚合根；含基本資料、收案資訊、報告結果、追蹤類型、基準日（T0）、結案代碼、待確認旗標。
- **Exam**：歷次 LDCT 檢查摘要（來源：HIS，雛型 Mock）。
- **NoduleSummary**：結節數、最大徑、追蹤建議（來源：Power BI，雛型 Mock）。
- **QuestionnaireSnapshot**：Q100 肺癌風險等（問卷系統 Mock）。
- **FollowUpPlan**：追蹤策略（胸內外門診／3 個月／6 個月／1 年）。
- **TouchpointEvent**：簡訊或電訪紀錄（時間、結果、通道）。
- **DiagnosisSummary**：確診診斷、日期、方式、病理、分期、是否惡性（HIS Mock）。

## 報告判讀規則（PRD 4.3）

若 **追蹤類型** 為下列之一，則 **報告結果 = 異常**：

- 胸內外門診
- 3 個月追蹤
- 6 個月追蹤

其餘追蹤類型 → **正常**。（雛型不實作 Lung-RADS 自動判讀；`followUpType` 視為已匯入或人工確認欄位。）

## 追蹤時程規則（PRD 4.5）

以 **基準日 `t0`**（建議：異常判定日或收案確認日，雛型以個案欄位 `baselineDate` 表示）：

| 追蹤類型 | 第一次簡訊 | 電訪窗口 | 逾期 |
|---------|------------|----------|------|
| 胸內外門診、3 個月 | T0 + 30 日 | T0 + 30～90 日 | > T0 + 90 日且未完成應有電訪／結案 |
| 6 個月 | T0 + 30 日 | T0 + 30～90 日 | 同上 |
| 1 年 | 可直接結案 | — | — |

**雛型簡化**：逾期 =「今日 > T0+90」且個案仍為「追蹤中」且電訪完成數未達策略門檻（胸內外／3 個月：至少 2 次電訪嘗試可視為完成策略為簡訊→電訪→電訪，以 `requiredCallAttempts` 與實際 `call` 事件數比對；6 個月：至少 1 次電訪）。實作細節見 `src/domain/followUp.ts`。

## 結案代碼（PRD 4.8）

| 代碼 | 說明 |
|------|------|
| 0 | 失聯 |
| 1 | 外院 |
| 2 | 本院 |
| 3 | 複檢 |
| 4 | 確診 |
| 5 | 衛教 |
| 6 | 其他癌 |

## 收案批價碼（PRD 4.1）

- 自費：`7422066`、`PE00041`
- 健保：`7422046`

## REST API 契約（Mock 與未來後端對齊）

- `GET /api/cases?query...`  
  Query：`examDateFrom`、`examDateTo`、`intakeDateFrom`、`intakeDateTo`、`mrn`、`idNumber`、`name`、`reportResult`（normal|abnormal）、`followUpType`、`pendingConfirm`（boolean）、`page`、`pageSize`。
- `GET /api/cases/:id`：個案詳情（含子資源嵌套或同層欄位）。
- `PATCH /api/cases/:id`：可更新 `closureCode`、`pendingConfirm`、`events` 追加（雛型可僅支援記憶體內更新或提示重新整理）。

回應 JSON 型別見 `prototypes/ldct-ui/src/api/types.ts`。

## 病理惡性提示（PRD 4.7）

若 `diagnosis.pathologyMalignant === true`，個案詳情頁顯示醒目提示（通知個管師）。

## 權限（雛型）

- **個管師**：可檢視、標記電訪、觸發「示範結案」按鈕。
- **唯讀**：隱藏或 disabled 編輯／新增動作。

## 資料與合規

- 種子資料全為虛構；可選「去識別預覽」僅遮罩姓名／身分證片段。
