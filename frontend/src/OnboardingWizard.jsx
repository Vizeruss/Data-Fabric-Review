import React, { useState } from "react";

export default function OnboardingWizard({ language, onClose, onOpenImport, onOpenVisualEditor, onOpenHelp }) {
  const ru = language === "ru";
  const [step, setStep] = useState(0);
  const steps = ru
    ? ["Добавление схемы", "Настройка схемы", "Правила генерации", "Генерация", "Результат"]
    : ["Add schema", "Configure schema", "Generation rules", "Generate", "Result"];
  const descriptions = ru
    ? [
      "Вставьте YAML, загрузите файл или импортируйте структуру PostgreSQL/SQLite.",
      "Просмотрите таблицы и откройте визуальный редактор для изменений.",
      "Настройте локальные черновики min/max для числовых полей.",
      "Запустите существующее задание и следите за очередью и прогрессом.",
      "Просмотрите таблицы, скачайте доступный формат и вернитесь к истории.",
    ]
    : [
      "Paste YAML, load a file, or import PostgreSQL/SQLite structure.",
      "Review tables and open the visual editor to make changes.",
      "Configure local draft min/max rules for numeric fields.",
      "Start the existing job and follow queue and progress.",
      "Review tables, download an available format, and return to history.",
    ];
  return (
    <div className="onboarding-backdrop" role="presentation">
      <section className="onboarding-modal" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
        <header>
          <div><p>Data Fabric</p><h2 id="onboarding-title">{ru ? "Быстрый старт" : "Quick start"}</h2></div>
          <button type="button" onClick={onClose} aria-label={ru ? "Закрыть" : "Close"}>×</button>
        </header>
        <div className="onboarding-progress" aria-label={ru ? "Этапы" : "Steps"}>
          {steps.map((name, index) => (
            <button type="button" className={index === step ? "active" : index < step ? "complete" : ""} key={name} onClick={() => setStep(index)}>
              <span>{index + 1}</span>{name}
            </button>
          ))}
        </div>
        <div className="onboarding-content">
          <h3>{steps[step]}</h3>
          <p>{descriptions[step]}</p>
          {step === 0 && <button type="button" onClick={onOpenImport}>{ru ? "Импорт схемы" : "Import schema"}</button>}
          {step === 1 && <button type="button" onClick={onOpenVisualEditor}>{ru ? "Открыть визуальный редактор" : "Open visual editor"}</button>}
          {step === 5 && null}
          {step >= 2 && <button type="button" onClick={onOpenHelp}>{ru ? "Открыть справку YAML" : "Open YAML help"}</button>}
        </div>
        <footer>
          <button type="button" onClick={onClose}>{ru ? "Пропустить" : "Skip"}</button>
          <div>
            <button type="button" disabled={step === 0} onClick={() => setStep(value => value - 1)}>{ru ? "Назад" : "Back"}</button>
            <button type="button" className="primary" onClick={step === steps.length - 1 ? onClose : () => setStep(value => value + 1)}>
              {step === steps.length - 1 ? (ru ? "Начать работу" : "Start") : (ru ? "Далее" : "Next")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
