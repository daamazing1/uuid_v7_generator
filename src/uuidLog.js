import SQLiteAsyncESMFactory from 'wa-sqlite/dist/wa-sqlite-async.mjs';
import sqliteWasmUrl from 'wa-sqlite/dist/wa-sqlite-async.wasm?url';
import * as SQLite from 'wa-sqlite';
import { IDBBatchAtomicVFS } from 'wa-sqlite/src/examples/IDBBatchAtomicVFS.js';

const DB_NAME = 'uuid-history.db';
const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS uuid_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT NOT NULL,
    created_at TEXT NOT NULL,
    browser_language TEXT NOT NULL
  );
`;

let dbPromise;

const openDatabase = async () => {
  if (!dbPromise) {
    dbPromise = (async () => {
      const module = await SQLiteAsyncESMFactory({
        locateFile: (file) => (file.endsWith('.wasm') ? sqliteWasmUrl : file)
      });
      const sqlite3 = SQLite.Factory(module);
      const vfs = new IDBBatchAtomicVFS('uuid-history');
      sqlite3.vfs_register(vfs, false);
      const db = await sqlite3.open_v2(DB_NAME, 0x06, vfs.name);
      await sqlite3.exec(db, CREATE_TABLE_SQL);
      return { sqlite3, db };
    })();
  }
  return dbPromise;
};

export const recordUuid = async ({ uuid, createdAt, browserLanguage }) => {
  const { sqlite3, db } = await openDatabase();
  await sqlite3.execWithParams(
    db,
    'INSERT INTO uuid_log (uuid, created_at, browser_language) VALUES (?, ?, ?);',
    [uuid, createdAt, browserLanguage]
  );
};

export const runQuery = async (sql) => {
  const { sqlite3, db } = await openDatabase();
  return sqlite3.execWithParams(db, sql);
};
