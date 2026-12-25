import React, { useEffect, useMemo, useState } from "react";
import * as yaml from "js-yaml";

const TYPES = ["string", "integer", "number", "boolean", "date", "datetime", "text", "uuid", "email"];

function isObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function uniqueName(base, names) {
  if (!names.includes(base)) return base;
  let index = 2;
  while (names.includes(`${base}_${index}`)) index++;
  return `${base}_${index}`;
}

export default function SchemaConstructor({ text, language, onCancel, onSave }) {
  const ru = language === "ru";
  const [document, setDocument] = useState(null);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [selectedTable, setSelectedTable] = useState("");
  const [selectedField, setSelectedField] = useState("");
  const [tableQuery, setTableQuery] = useState("");
  const [fieldQuery, setFieldQuery] = useState("");
  const [tab, setTab] = useState("fields");

  useEffect(() => {
    try {
      const parsed = text.trim() ? yaml.load(text) : {};
      if (!isObject(parsed)) throw new Error(ru ? "YAML должен описывать объект схемы." : "YAML must describe a schema object.");
      if (parsed.tables !== undefined && (!isObject(parsed.tables))) throw new Error(ru ? "tables должен быть объектом." : "tables must be an object.");
      const next = parsed.tables ? structuredClone(parsed) : {...structuredClone(parsed), tables: {}};
      next.tables = isObject(next.tables) ? next.tables : {};
      setDocument(next);
      setError("");
      setDirty(false);
      const first = Object.keys(next.tables)[0] || "";
      setSelectedTable(first);
      setSelectedField(first ? Object.keys(next.tables[first]?.columns || {})[0] || "" : "");
    } catch (parseError) {
      setDocument(null);
      setError(parseError?.reason || parseError?.message || (ru ? "Некорректный YAML." : "Invalid YAML."));
    }
  }, [text, ru]);

  const tables = isObject(document?.tables) ? document.tables : {};
  const tableNames = Object.keys(tables);
  const table = selectedTable ? tables[selectedTable] : null;
  const columns = isObject(table?.columns) ? table.columns : {};
  const fieldNames = Object.keys(columns);
  const filteredTables = tableNames.filter(name => name.toLowerCase().includes(tableQuery.toLowerCase()));
  const filteredFields = fieldNames.filter(name => name.toLowerCase().includes(fieldQuery.toLowerCase()));
  const typeOptions = useMemo(() => {
    const unknown = selectedField && columns[selectedField]
      ? [typeof columns[selectedField] === "object" ? columns[selectedField].type : columns[selectedField]]
      : [];
    return Array.from(new Set([...TYPES, ...unknown.filter(Boolean)]));
  }, [selectedField, columns]);

  function mutate(updater) {
    setDocument(current => {
      const next = structuredClone(current);
      updater(next);
      return next;
    });
    setDirty(true);
  }

  function selectTable(name) {
    setSelectedTable(name);
    setSelectedField(Object.keys(tables[name]?.columns || {})[0] || "");
  }

  function addTable() {
    const name = uniqueName(ru ? "новая_таблица" : "new_table", tableNames);
    mutate(next => {
      next.tables[name] = {columns: {id: {type: "integer", primary_key: true}}};
    });
    setSelectedTable(name);
    setSelectedField("id");
  }

  function copyTable() {
    if (!table) return;
    const name = uniqueName(`${selectedTable}_copy`, tableNames);
    mutate(next => { next.tables[name] = structuredClone(next.tables[selectedTable]); });
    selectTable(name);
  }

  function renameTable(name) {
    const nextName = name.trim();
    if (!nextName || nextName === selectedTable || tableNames.includes(nextName)) return;
    mutate(next => {
      const entries = Object.entries(next.tables).map(([key, value]) => [key === selectedTable ? nextName : key, value]);
      next.tables = Object.fromEntries(entries);
    });
    setSelectedTable(nextName);
  }

  function deleteTable() {
    if (!table || !window.confirm(ru ? `Удалить таблицу "${selectedTable}"?` : `Delete table "${selectedTable}"?`)) return;
    mutate(next => { delete next.tables[selectedTable]; });
    const remaining = tableNames.filter(name => name !== selectedTable);
    selectTable(remaining[0] || "");
  }

  function addField() {
    if (!selectedTable) return;
    const name = uniqueName("new_field", fieldNames);
    mutate(next => {
      const currentTable = next.tables[selectedTable];
      currentTable.columns = isObject(currentTable.columns) ? currentTable.columns : {};
      currentTable.columns[name] = {type: "string"};
    });
    setSelectedField(name);
  }

  function copyField() {
    if (!selectedField) return;
    const name = uniqueName(`${selectedField}_copy`, fieldNames);
    mutate(next => {
      next.tables[selectedTable].columns[name] = structuredClone(next.tables[selectedTable].columns[selectedField]);
    });
    setSelectedField(name);
  }

  function renameField(name) {
    const nextName = name.trim();
    if (!nextName || nextName === selectedField || fieldNames.includes(nextName)) return;
    mutate(next => {
      const entries = Object.entries(next.tables[selectedTable].columns).map(([key, value]) => [key === selectedField ? nextName : key, value]);
      next.tables[selectedTable].columns = Object.fromEntries(entries);
    });
    setSelectedField(nextName);
  }

  function deleteField() {
    if (!selectedField || !window.confirm(ru ? `Удалить поле "${selectedField}"?` : `Delete field "${selectedField}"?`)) return;
    mutate(next => { delete next.tables[selectedTable].columns[selectedField]; });
    setSelectedField(fieldNames.find(name => name !== selectedField) || "");
  }

  function updateColumn(updater) {
    mutate(next => {
      const tableColumns = next.tables[selectedTable].columns;
      const current = tableColumns[selectedField];
      if (!isObject(current)) tableColumns[selectedField] = {type: String(current || "string")};
      updater(tableColumns[selectedField]);
    });
  }

  function updateTable(updater) {
    mutate(next => updater(next.tables[selectedTable]));
  }

  function cancel() {
    if (dirty && !window.confirm(ru ? "Несохранённые изменения будут потеряны. Закрыть конструктор?" : "Unsaved changes will be lost. Close the constructor?")) return;
    onCancel();
  }

  function save() {
    try {
      onSave(yaml.dump(document, {lineWidth: -1, noRefs: true}));
      setDirty(false);
    } catch (saveError) {
      setError(saveError?.message || (ru ? "Не удалось сохранить YAML." : "Could not save YAML."));
    }
  }

  if (!document) {
    return (
      <div className="schema-constructor-backdrop">
        <section className="schema-constructor schema-constructor-error" role="dialog" aria-modal="true" aria-label={ru ? "Конструктор схемы" : "Schema constructor"}>
          <header><h2>{ru ? "Конструктор схемы" : "Schema constructor"}</h2><button type="button" onClick={onCancel}>×</button></header>
          <div className="schema-constructor-alert" role="alert">{error}</div>
          <footer><button type="button" onClick={onCancel}>{ru ? "Вернуться к YAML" : "Back to YAML"}</button></footer>
        </section>
      </div>
    );
  }

  const field = selectedField ? columns[selectedField] : null;
  const fieldConfig = isObject(field) ? field : {type: String(field || "string")};

  return (
    <div className="schema-constructor-backdrop">
      <section className="schema-constructor" role="dialog" aria-modal="true" aria-label={ru ? "Конструктор схемы" : "Schema constructor"}>
        <header className="schema-constructor-topbar">
          <div>
            <p>Data Fabric</p>
            <h2>{ru ? "Конструктор схемы" : "Schema constructor"}</h2>
          </div>
          <div className="schema-constructor-status"><span className={dirty ? "is-dirty" : ""}>{dirty ? (ru ? "Есть несохранённые изменения" : "Unsaved changes") : (ru ? "Синхронизировано" : "In sync")}</span></div>
          <div className="schema-constructor-top-actions">
            <button type="button" onClick={cancel}>{ru ? "Отмена" : "Cancel"}</button>
            <button type="button" className="primary" onClick={save}>{ru ? "Сохранить" : "Save"}</button>
          </div>
        </header>
        <div className="schema-constructor-tabs" role="tablist">
          <button type="button" className={tab === "fields" ? "active" : ""} onClick={() => setTab("fields")}>{ru ? "Редактор" : "Editor"}</button>
          <button type="button" className={tab === "yaml" ? "active" : ""} onClick={() => setTab("yaml")}>{ru ? "YAML" : "YAML"}</button>
        </div>
        {tab === "fields" ? (
          <div className="schema-constructor-layout">
            <aside className="schema-constructor-tables">
              <div className="schema-constructor-panel-title"><strong>{ru ? "Таблицы" : "Tables"}</strong><span>{tableNames.length}</span></div>
              <input className="schema-constructor-search" value={tableQuery} onChange={event => setTableQuery(event.target.value)} placeholder={ru ? "Поиск таблиц…" : "Search tables…"} />
              <button type="button" className="schema-constructor-add" onClick={addTable}>＋ {ru ? "Новая таблица" : "New table"}</button>
              <div className="schema-constructor-table-list">
                {filteredTables.map(name => (
                  <button type="button" className={name === selectedTable ? "active" : ""} key={name} onClick={() => selectTable(name)}>
                    <span>▤</span><strong>{name}</strong><small>{Object.keys(tables[name]?.columns || {}).length} {ru ? "полей" : "fields"}</small>
                  </button>
                ))}
              </div>
              {!tableNames.length && <div className="schema-constructor-empty">{ru ? "Создайте первую таблицу" : "Create your first table"}</div>}
            </aside>
            <main className="schema-constructor-work">
              {!selectedTable ? (
                <div className="schema-constructor-empty-state"><h3>{ru ? "Схема пустая" : "Schema is empty"}</h3><p>{ru ? "Создайте таблицу, чтобы начать." : "Create a table to begin."}</p><button type="button" onClick={addTable}>＋ {ru ? "Создать таблицу" : "Create table"}</button></div>
              ) : (
                <>
                  <div className="schema-constructor-work-header">
                    <div><span>{ru ? "Таблица" : "Table"}</span><input key={selectedTable} defaultValue={selectedTable} onBlur={event => renameTable(event.target.value)} /></div>
                    <div className="schema-constructor-actions">
                      <button type="button" onClick={copyTable}>{ru ? "Копировать" : "Copy"}</button>
                      <button type="button" className="danger" onClick={deleteTable}>{ru ? "Удалить" : "Delete"}</button>
                    </div>
                  </div>
                  <div className="schema-constructor-field-toolbar">
                    <input value={fieldQuery} onChange={event => setFieldQuery(event.target.value)} placeholder={ru ? "Поиск полей…" : "Search fields…"} />
                    <button type="button" onClick={addField}>＋ {ru ? "Поле" : "Field"}</button>
                  </div>
                  <div className="schema-constructor-fields">
                    {filteredFields.map(name => {
                      const config = isObject(columns[name]) ? columns[name] : {type: String(columns[name] || "string")};
                      return (
                        <button type="button" className={name === selectedField ? "active" : ""} key={name} onClick={() => setSelectedField(name)}>
                          <span className="field-icon">#</span>
                          <strong>{name}</strong>
                          <small>{config.type || "string"}{config.primary_key ? " · PK" : ""}</small>
                          <span className="field-more">•••</span>
                        </button>
                      );
                    })}
                    {!fieldNames.length && <div className="schema-constructor-empty">{ru ? "В таблице нет полей" : "No fields in this table"}</div>}
                  </div>
                </>
              )}
            </main>
            <aside className="schema-constructor-properties">
              {!selectedTable ? (
                <div className="schema-constructor-empty">{ru ? "Выберите таблицу" : "Select a table"}</div>
              ) : (
                <>
                  <div className="schema-constructor-panel-title"><strong>{ru ? "Свойства" : "Properties"}</strong></div>
                  <label>{ru ? "Описание таблицы" : "Table description"}
                    <textarea value={table.description || ""} onChange={event => updateTable(current => { current.description = event.target.value; })} />
                  </label>
                  {selectedField ? (
                    <div className="schema-constructor-field-properties">
                      <label>{ru ? "Название поля" : "Field name"}<input key={selectedField} defaultValue={selectedField} onBlur={event => renameField(event.target.value)} /></label>
                      <label>{ru ? "Тип" : "Type"}
                        <select value={fieldConfig.type || "string"} onChange={event => updateColumn(current => { current.type = event.target.value; })}>
                          {typeOptions.map(type => <option value={type} key={type}>{type}</option>)}
                        </select>
                      </label>
                      <label className="schema-constructor-check"><input type="checkbox" checked={!!fieldConfig.primary_key} onChange={event => updateColumn(current => { current.primary_key = event.target.checked; })} />{ru ? "Первичный ключ" : "Primary key"}</label>
                      <label className="schema-constructor-check"><input type="checkbox" checked={fieldConfig.nullable !== false} onChange={event => updateColumn(current => { current.nullable = event.target.checked; })} />Nullable</label>
                      <label className="schema-constructor-check"><input type="checkbox" checked={!!fieldConfig.unique} onChange={event => updateColumn(current => { current.unique = event.target.checked; })} />{ru ? "Уникальное" : "Unique"}</label>
                      <label>{ru ? "Описание" : "Description"}<textarea value={fieldConfig.description || ""} onChange={event => updateColumn(current => { current.description = event.target.value; })} /></label>
                      <div className="schema-constructor-property-actions">
                        <button type="button" onClick={copyField}>{ru ? "Копировать поле" : "Copy field"}</button>
                        <button type="button" className="danger" onClick={deleteField}>{ru ? "Удалить поле" : "Delete field"}</button>
                      </div>
                    </div>
                  ) : <div className="schema-constructor-empty">{ru ? "Выберите поле" : "Select a field"}</div>}
                </>
              )}
            </aside>
          </div>
        ) : (
          <div className="schema-constructor-yaml">
            <textarea value={yaml.dump(document, {lineWidth: -1, noRefs: true})} readOnly aria-label={ru ? "YAML схемы" : "Schema YAML"} />
          </div>
        )}
      </section>
    </div>
  );
}
