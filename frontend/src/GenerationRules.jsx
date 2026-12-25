import React, { useEffect, useMemo, useState } from "react";
import * as yaml from "js-yaml";

const numericTypes = new Set(["integer", "int", "bigint", "smallint", "number", "decimal", "numeric", "float", "double"]);

function tablesFromYaml(text) {
  if (!text?.trim()) return {};
  try {
    const document = yaml.load(text);
    return document?.tables && typeof document.tables === "object" && !Array.isArray(document.tables)
      ? document.tables
      : {};
  } catch {
    return {};
  }
}

export default function GenerationRules({ text, language, rules, onRulesChange }) {
  const ru = language === "ru";
  const tables = useMemo(() => tablesFromYaml(text), [text]);
  const tableNames = Object.keys(tables);
  const [tableName, setTableName] = useState(tableNames[0] || "");
  const [fieldName, setFieldName] = useState("");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [validationError, setValidationError] = useState("");
  const [editingKey, setEditingKey] = useState("");

  useEffect(() => {
    if (!tableNames.includes(tableName)) setTableName(tableNames[0] || "");
  }, [tableNames.join("|"), tableName]);

  const fields = useMemo(() => {
    const table = tables[tableName];
    if (!table?.columns || typeof table.columns !== "object" || Array.isArray(table.columns)) return [];
    return Object.entries(table.columns).flatMap(([name, config]) => {
      const type = typeof config === "object" && config ? config.type : config;
      return numericTypes.has(String(type || "").toLowerCase()) ? [name] : [];
    });
  }, [tables, tableName]);

  useEffect(() => {
    if (!fields.includes(fieldName)) setFieldName(fields[0] || "");
  }, [fields.join("|"), fieldName]);

  function addRule(event) {
    event.preventDefault();
    if (!tableName || !fieldName) return;
    if (minimum !== "" && maximum !== "" && Number(minimum) > Number(maximum)) {
      setValidationError(ru ? "Минимум не может быть больше максимума." : "Minimum cannot be greater than maximum.");
      return;
    }
    setValidationError("");
    const nextRules = {
      ...rules,
      [`${tableName}.${fieldName}`]: {
        table: tableName,
        field: fieldName,
        min: minimum === "" ? null : Number(minimum),
        max: maximum === "" ? null : Number(maximum),
        enabled: editingKey ? rules[editingKey]?.enabled !== false : true,
      },
    };
    if (editingKey && editingKey !== `${tableName}.${fieldName}`) delete nextRules[editingKey];
    onRulesChange(nextRules);
    setEditingKey("");
    setMinimum("");
    setMaximum("");
  }

  function editRule(key, rule) {
    setEditingKey(key);
    setTableName(rule.table);
    setFieldName(rule.field);
    setMinimum(rule.min ?? "");
    setMaximum(rule.max ?? "");
  }

  return (
    <section className="generation-rules" aria-labelledby="generation-rules-title">
      <div className="generation-rules-heading">
        <div>
          <h2 id="generation-rules-title">{ru ? "Правила генерации" : "Generation rules"}</h2>
          <p>{ru ? "Локальные черновики ограничений. Контракт backend не определён, поэтому они не отправляются." : "Local draft constraints. The backend contract is undetermined, so these are not sent."}</p>
        </div>
      </div>
      <form className="generation-rules-form" onSubmit={addRule}>
        <label>{ru ? "Таблица" : "Table"}
          <select value={tableName} onChange={event => setTableName(event.target.value)}>
            {!tableNames.length && <option value="">{ru ? "Нет таблиц" : "No tables"}</option>}
            {tableNames.map(name => <option value={name} key={name}>{name}</option>)}
          </select>
        </label>
        <label>{ru ? "Числовое поле" : "Numeric field"}
          <select value={fieldName} onChange={event => setFieldName(event.target.value)}>
            {!fields.length && <option value="">{ru ? "Нет числовых полей" : "No numeric fields"}</option>}
            {fields.map(name => <option value={name} key={name}>{name}</option>)}
          </select>
        </label>
        <label>{ru ? "Минимум" : "Minimum"}<input type="number" value={minimum} onChange={event => setMinimum(event.target.value)} /></label>
        <label>{ru ? "Максимум" : "Maximum"}<input type="number" value={maximum} onChange={event => setMaximum(event.target.value)} /></label>
        <button type="submit" disabled={!tableName || !fieldName}>{editingKey ? (ru ? "Обновить правило" : "Update rule") : (ru ? "Сохранить правило" : "Save rule")}</button>
      </form>
      {validationError && <p className="generation-rules-error" role="alert">{validationError}</p>}
      <div className="generation-rules-list">
        {!Object.keys(rules).length && <p>{ru ? "Правила ещё не настроены." : "No rules configured."}</p>}
        {Object.entries(rules).map(([key, rule]) => (
          <div className="generation-rule" key={key}>
            <strong>{rule.table}.{rule.field}</strong>
            <span>{ru ? "min" : "min"}: {rule.min ?? "—"} · {ru ? "max" : "max"}: {rule.max ?? "—"}</span>
            <label className="generation-rule-toggle">
              <input type="checkbox" checked={rule.enabled !== false} onChange={event => onRulesChange({...rules, [key]: {...rule, enabled: event.target.checked}})} />
              {ru ? "Включено" : "Enabled"}
            </label>
            <button type="button" onClick={() => editRule(key, rule)}>{ru ? "Изменить" : "Edit"}</button>
            <button type="button" onClick={() => onRulesChange(Object.fromEntries(Object.entries(rules).filter(([ruleKey]) => ruleKey !== key)))}>{ru ? "Удалить" : "Delete"}</button>
          </div>
        ))}
      </div>
    </section>
  );
}
