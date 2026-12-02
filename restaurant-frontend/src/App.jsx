import { useState } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import TablePage from './pages/TablePage/TablePage';
import './App.css';

function App() {
  const [selectedTable, setSelectedTable] = useState(null);

  return (
      <div className="app">
        <Sidebar
            selectedTable={selectedTable}
            onSelectTable={setSelectedTable}
        />

        <main className="app-main">
          {selectedTable ? (
              <TablePage
                  key={selectedTable.tableName}
                  table={selectedTable}
              />
          ) : (
              <div className="app-placeholder">
                Select a table to view its data
              </div>
          )}
        </main>
      </div>
  );
}

export default App;
