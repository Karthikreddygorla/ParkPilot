const CrudController = require('./CrudController');
const Space = require('../models/Space');

class SpaceController extends CrudController {
  constructor() { super({ model: Space, view: 'spaces', base: '/spaces', singular: 'space', plural: 'spaces' }); }
  async listData(req) {
    const type = Space.TYPES.includes(req.query.type) ? req.query.type : '';
    const status = Space.STATUSES.includes(req.query.status) ? req.query.status : '';
    return { spaces: await Space.list({ type, status }), type, status, TYPES: Space.TYPES, STATUSES: Space.STATUSES };
  }
  async showData(space) { return { space, reservations: await Space.reservationsFor(space.space_id) }; }
  async lookups() { return { TYPES: Space.TYPES, STATUSES: Space.STATUSES }; }
  blank() { return { space_type: 'STANDARD', operational_status: 'AVAILABLE' }; }
  heading(row) { return `Space ${row.space_code}`; }
}

module.exports = SpaceController;
