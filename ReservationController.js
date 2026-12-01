const CrudController = require('./CrudController');
const Reservation = require('../models/Reservation');
const ParkingSession = require('../models/ParkingSession');
const Space = require('../models/Space');
const Vehicle = require('../models/Vehicle');

class ReservationController extends CrudController {
  constructor() { super({ model: Reservation, view: 'reservations', base: '/reservations', singular: 'reservation', plural: 'reservations' }); }

  async listData(req) {
    const q = req.query;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(q.date || '') ? q.date : '';
    const space = /^\d+$/.test(q.space || '') ? q.space : '';
    const status = Reservation.STATUSES.includes(q.status) ? q.status : '';
    return {
      reservations: await Reservation.list({ date, space, status }),
      spaces: await Space.list(), date, space, status, STATUSES: Reservation.STATUSES
    };
  }

  async lookups() {
    const spaces = (await Space.list()).filter(s => s.operational_status === 'AVAILABLE');
    return { vehicles: await Vehicle.withOwners(), spaces, STATUSES: Reservation.STATUSES };
  }

  blank() { return { status: 'CONFIRMED' }; }

  // database DATETIME 'YYYY-MM-DD HH:MM:SS' -> value for <input type="datetime-local">
  toForm(row) {
    const dt = v => String(v).slice(0, 16).replace(' ', 'T');
    return { ...row, start_time: dt(row.start_time), end_time: dt(row.end_time) };
  }

  show = (req, res) => res.redirect(`/reservations/${req.params.id}/edit`);

  // Cancel without opening the edit form
  cancel = async (req, res, next) => {
    try {
      await Reservation.updateById(req.params.id, { status: 'CANCELLED' });
      res.redirect('/reservations?notice=Reservation%20cancelled.');
    } catch (e) { next(e); }
  };

  checkIn = async (req, res, next) => {
    try {
      const problem = await ParkingSession.checkIn(req.params.id);
      res.redirect('/reservations?' + (problem ? 'error=' : 'notice=') + encodeURIComponent(problem || 'Vehicle checked in.'));
    } catch (e) { next(e); }
  };

  checkOut = async (req, res, next) => {
    try {
      const problem = await ParkingSession.checkOut(req.params.id);
      res.redirect('/reservations?' + (problem ? 'error=' : 'notice=') + encodeURIComponent(problem || 'Vehicle checked out.'));
    } catch (e) { next(e); }
  };

  extraRoutes(r) {
    r.post('/:id/cancel', this.cancel);
    r.post('/:id/checkin', this.checkIn);
    r.post('/:id/checkout', this.checkOut);
  }
}

module.exports = ReservationController;
