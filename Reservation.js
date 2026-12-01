const db = require('../db');
const BaseModel = require('./BaseModel');
const Space = require('./Space');

class Reservation extends BaseModel {
  static table = 'reservations';
  static pk = 'reservation_id';
  static label = 'Reservation';
  static STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED'];

  // Reservations with space, vehicle, customer and session state; optional filters
  static async list({ date = '', space = '', status = '' } = {}) {
    const where = [], params = [];
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) { where.push('DATE(r.start_time) = ?'); params.push(date); }
    if (/^\d+$/.test(space)) { where.push('r.space_id = ?'); params.push(space); }
    if (this.STATUSES.includes(status)) { where.push('r.status = ?'); params.push(status); }
    const [rows] = await db.query(
      `SELECT r.reservation_id, r.start_time, r.end_time, r.status, s.space_code, v.registration_number, c.full_name,
              ps.session_status
         FROM reservations r
         JOIN parking_spaces s ON s.space_id = r.space_id
         JOIN vehicles v ON v.vehicle_id = r.vehicle_id
         JOIN customers c ON c.customer_id = v.customer_id
         LEFT JOIN parking_sessions ps ON ps.reservation_id = r.reservation_id
         ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY r.start_time`, params);
    return rows;
  }

  static async upcoming(limit = 10) {
    const [rows] = await db.query(
      `SELECT r.reservation_id, r.start_time, r.end_time, r.status, s.space_code, v.registration_number
         FROM reservations r
         JOIN parking_spaces s ON s.space_id = r.space_id
         JOIN vehicles v ON v.vehicle_id = r.vehicle_id
        WHERE r.status <> 'CANCELLED' ORDER BY r.start_time LIMIT ?`, [limit]);
    return rows;
  }

  // Is the space already booked at any point in [start, end)? Cancelled bookings do not count.
  static async overlaps(spaceId, start, end, ignoreId = 0) {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS n FROM reservations
        WHERE space_id = ? AND status <> 'CANCELLED' AND reservation_id <> ?
          AND start_time < ? AND end_time > ?`, [spaceId, ignoreId, end, start]);
    return row.n > 0;
  }

  // Needs the database (space status, double booking), so it is async
  static async validate(body, ignoreId = 0) {
    const errors = [];
    const fix = v => String(v || '').trim().replace('T', ' ').slice(0, 16) + ':00';
    const clean = {
      vehicle_id: /^\d+$/.test(body.vehicle_id || '') ? Number(body.vehicle_id) : null,
      space_id: /^\d+$/.test(body.space_id || '') ? Number(body.space_id) : null,
      start_time: fix(body.start_time),
      end_time: fix(body.end_time),
      status: body.status || 'CONFIRMED'
    };
    const okDate = v => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:00$/.test(v) && !isNaN(new Date(v.replace(' ', 'T')));
    if (!clean.vehicle_id) errors.push('Choose a vehicle.');
    if (!clean.space_id) errors.push('Choose a parking space.');
    if (!this.oneOf(clean.status, this.STATUSES)) errors.push('Choose a status.');
    if (!okDate(clean.start_time)) errors.push('Enter a valid start date and time.');
    if (!okDate(clean.end_time)) errors.push('Enter a valid end date and time.');
    if (!errors.length && clean.end_time <= clean.start_time) errors.push('The end time must be after the start time.');
    if (!errors.length && clean.status !== 'CANCELLED') {
      const space = await Space.find(clean.space_id);
      if (!space) errors.push('That space does not exist.');
      else if (space.operational_status !== 'AVAILABLE') errors.push(`Space ${space.space_code} is ${space.operational_status.replace(/_/g, ' ').toLowerCase()} and cannot be booked.`);
      else if (await this.overlaps(clean.space_id, clean.start_time, clean.end_time, ignoreId))
        errors.push(`Space ${space.space_code} is already booked during that time. Pick another time or space.`);
    }
    return { errors, clean };
  }
}

module.exports = Reservation;
