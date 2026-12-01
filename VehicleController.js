const CrudController = require('./CrudController');
const Vehicle = require('../models/Vehicle');
const Customer = require('../models/Customer');

class VehicleController extends CrudController {
  constructor() { super({ model: Vehicle, view: 'vehicles', base: '/vehicles', singular: 'vehicle', plural: 'vehicles' }); }
  async lookups() { return { customers: await Customer.list(), TYPES: Vehicle.TYPES }; }
  // /vehicles/new?customer=3 pre-selects the owner
  blank(req) { return { customer_id: req.query.customer || '', vehicle_type: 'CAR' }; }
  show = (req, res) => res.redirect(`/vehicles/${req.params.id}/edit`);
}

module.exports = VehicleController;
