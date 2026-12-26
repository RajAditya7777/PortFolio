/**
 * Read inside render loops. `velocity` is the latest smooth-scroll velocity, and `bend` is
 * an eased, limited version of it that tilts the page's edges and text.
 */
export const scrollState = { velocity: 0, bend: 0 };

/** Rise of a sheet's edge across the full screen width, as a share of `bend`. */
export const EDGE_TILT = 0.25;
