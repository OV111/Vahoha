import { dbOf, respond } from "../../../utils/respond.js";
import {
  getLeaderboardService,
  getMyCommunityService,
  getSpaceService,
  listPeopleService,
  listSpacesService,
  setListingService,
} from "../services/communityService.js";

export const spaces = respond((req) => listSpacesService(dbOf(req)));

export const space = respond((req) => getSpaceService(dbOf(req), req.params.id));

export const people = respond((req) => listPeopleService(dbOf(req), req.user._id, req.query));

export const leaderboard = respond((req) => getLeaderboardService(dbOf(req), req.user._id, req.query.by));

export const me = respond((req) => getMyCommunityService(dbOf(req), req.user._id));

export const setListing = respond((req) => setListingService(dbOf(req), req.user._id, req.body.listed));
