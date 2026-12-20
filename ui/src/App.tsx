import { IssuesPage } from './issues/IssuesPage';

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Billy Issue Tracking System</h1>
      </header>
      <main>
        <IssuesPage />
      </main>
    </div>
  );
}
