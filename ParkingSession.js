const db = require('../db');
const BaseModel = require('./BaseModel');

// A parking session starts when a vehicle checks in against a reservation and ends at check-out.
class ParkingSession extends BaseModel {
  static table = 'parking_sessions';
  static pk = 'session_id';
  static label = 'Session';

  static async checkIn(reservationId) {
    const [[r]] = await db.query('SELECT status FROM reservations WHERE reservation_id = ?', [reservationId]);
    if (!r) return 'That reservation does not exist.';
    if (r.status !== 'CONFIRMED') return 'Only a confirmed reservation can be checked in.';
    const [[s]] = await db.query('SELECT session_id FROM parking_sessions WHERE reservation_id = ?', [reservationId]);
    if (s) return 'This reservation has already been checked in.';
    await db.query('INSERT INTO parking_sessions (reservation_id, check_in_time) VALUES (?, NOW())', [reservationId]);
    return null;
  }

  static async checkOut(reservationId) {
    const [res] = await db.query(
      `UPDATE parking_sessions SET check_out_time = NOW(), session_status = 'COMPLETED'
        WHERE reservation_id = ? AND session_status = 'ACTIVE'`, [reservationId]);
    return res.affectedRows ? null : 'There is no active session for this reservation.';
  }
}

module.exports = ParkingSession;
