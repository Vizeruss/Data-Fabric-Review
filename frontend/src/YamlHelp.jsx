import React from "react";

const example = `version: 1
tables:
  payments:
    rows: 60
    columns:
      id:
        type: integer
        primary_key: true
      amount:
        type: integer`;

export default function YamlHelp({ language, onClose }) {
  const ru = language === "ru";
  const items = ru
    ? [
      ["Что такое YAML-схема", "YAML описывает таблицы, поля и параметры генерации, которые принимает приложение."],
      ["Загрузка YAML", "Используйте «Прикрепить файл» или перетащите .yaml/.yml в редактор."],
      ["Структура таблиц", "Схема содержит version и tables; внутри tables перечисляются таблицы и их columns."],
      ["Изменение полей", "Редактируйте текст или используйте визуальный редактор. Он сохраняет изменения в текстовый YAML."],
      ["Правила генерации", "Формат backend для пользовательских ограничений не определён. Интерфейс хранит черновики локально и не отправляет их."],
      ["Генерация и результат", "Запустите существующее задание и следите за очередью; затем просмотрите таблицы и скачайте CSV, JSON или SQL."],
    ]
    : [
      ["What a YAML schema is", "YAML describes tables, fields, and generation parameters accepted by the application."],
      ["Loading YAML", "Use Attach file or drag a .yaml/.yml file into the editor."],
      ["Table structure", "A schema contains version and tables; tables contain columns."],
      ["Editing fields", "Edit text or use the visual editor. It writes changes back to the text YAML."],
      ["Generation rules", "The backend format for custom constraints is undetermined. The UI keeps drafts locally and does not send them."],
      ["Generation and result", "Start the existing job and follow the queue; then inspect tables and download CSV, JSON, or SQL."],
    ];
  return (
    <div className="yaml-help-backdrop" role="presentation">
      <section className="yaml-help-modal" role="dialog" aria-modal="true" aria-labelledby="yaml-help-title">
        <header><h2 id="yaml-help-title">{ru ? "Справка по YAML" : "YAML help"}</h2><button type="button" onClick={onClose} aria-label={ru ? "Закрыть" : "Close"}>×</button></header>
        <div className="yaml-help-content">
          {items.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
          <h3>{ru ? "Пример" : "Example"}</h3>
          <pre>{example}</pre>
        </div>
        <footer><button type="button" onClick={onClose}>{ru ? "Закрыть" : "Close"}</button></footer>
      </section>
    </div>
  );
}
