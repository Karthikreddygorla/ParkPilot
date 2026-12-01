const Space = require('../models/Space');
const Reservation = require('../models/Reservation');

class DashboardController {
  index = async (req, res, next) => {
    try {
      const { total, byStatus } = await Space.countByStatus();
      res.render('index', { title: 'Dashboard', total, byStatus, upcoming: await Reservation.upcoming(10) });
    } catch (e) { next(e); }
  };
}

module.exports = DashboardController;
