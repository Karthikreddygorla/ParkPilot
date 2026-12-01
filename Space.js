const db = require('../db');
const BaseModel = require('./BaseModel');

class Space extends BaseModel {
  static table = 'parking_spaces';
  static pk = 'space_id';
  static label = 'Space';
  static TYPES = ['STANDARD', 'ACCESSIBLE', 'EV'];
  static STATUSES = ['AVAILABLE', 'MAINTENANCE', 'OUT_OF_SERVICE'];
  static duplicateMessage = 'A space with that code already exists.';

  // Filter by type and status (values are checked against the allowed lists)
  static async list({ type = '', status = '' } = {}) {
    const where = [], params = [];
    if (this.TYPES.includes(type)) { where.push('space_type = ?'); params.push(type); }
    if (this.STATUSES.includes(status)) { where.push('operational_status = ?'); params.push(status); }
    const [rows] = await db.query(
      `SELECT space_id, space_code, space_type, operational_status, location_label
         FROM parking_spaces ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY space_code`, params);
    return rows;
  }

  static async countByStatus() {
    const [rows] = await db.query('SELECT operational_status AS status, COUNT(*) AS total FROM parking_spaces GROUP BY operational_status');
    const byStatus = { AVAILABLE: 0, MAINTENANCE: 0, OUT_OF_SERVICE: 0 };
    rows.forEach(r => { byStatus[r.status] = r.total; });
    return { byStatus, total: Object.values(byStatus).reduce((a, b) => a + b, 0) };
  }

  static async reservationsFor(id) {
    const [rows] = await db.query(
      `SELECT r.*, v.registration_number FROM reservations r
         JOIN vehicles v ON v.vehicle_id = r.vehicle_id WHERE r.space_id = ? ORDER BY r.start_time`, [id]);
    return rows;
  }

  static validate(body) {
    const errors = [];
    const clean = {
      space_code: this.text(body.space_code).toUpperCase(),
      space_type: body.space_type,
      operational_status: body.operational_status,
      location_label: this.text(body.location_label) || null
    };
    if (!/^[A-Z0-9-]{1,10}$/.test(clean.space_code)) errors.push('Enter a space code of up to 10 letters or digits, e.g. A05.');
    if (!this.oneOf(clean.space_type, this.TYPES)) errors.push('Choose a space type.');
    if (!this.oneOf(clean.operational_status, this.STATUSES)) errors.push('Choose a status.');
    if ((clean.location_label || '').length > 80) errors.push('The location is too long (80 characters at most).');
    return { errors, clean };
  }
}

module.exports = Space;
