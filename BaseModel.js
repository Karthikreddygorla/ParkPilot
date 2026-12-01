const db = require('../db');

// Parent class for every model. Holds the SQL that is the same for all tables.
// A subclass sets `table`, `pk` and the messages, and adds its own queries.
class BaseModel {
  static table = '';
  static pk = '';
  static label = 'Record';
  static duplicateMessage = 'That value is already in use.';

  static async find(id) {
    const [[row]] = await db.query(`SELECT * FROM ${this.table} WHERE ${this.pk} = ?`, [id]);
    return row || null;
  }

  // CREATE
  static async insert(data) {
    const cols = Object.keys(data);
    const [res] = await db.query(
      `INSERT INTO ${this.table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      Object.values(data));
    return res.insertId;
  }

  // UPDATE
  static async updateById(id, data) {
    const cols = Object.keys(data);
    await db.query(
      `UPDATE ${this.table} SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE ${this.pk} = ?`,
      [...Object.values(data), id]);
  }

  // DELETE
  static async remove(id) {
    const [res] = await db.query(`DELETE FROM ${this.table} WHERE ${this.pk} = ?`, [id]);
    return res.affectedRows;
  }

  // Turn a MySQL error into a message the user can read, or null if it is not one we expect.
  static friendlyError(err) {
    switch (err.code) {
      case 'ER_DUP_ENTRY': return this.duplicateMessage;
      case 'ER_ROW_IS_REFERENCED_2': return `This ${this.label.toLowerCase()} is still used by other records, so it cannot be deleted.`;
      case 'ER_NO_REFERENCED_ROW_2': return 'The selected customer, vehicle or space does not exist.';
      case 'ER_CHECK_CONSTRAINT_VIOLATED':
      case 'ER_CONSTRAINT_FAILED': return 'Those values break a database rule (for example the end time must be after the start time).';
      default: return null;
    }
  }

  // Small helpers used by the validate() methods of the subclasses
  static text(v) { return String(v == null ? '' : v).trim(); }
  static oneOf(v, list) { return list.includes(v); }
}

module.exports = BaseModel;
