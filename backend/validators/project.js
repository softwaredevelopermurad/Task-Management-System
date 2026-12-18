"use strict";

/**
 * validators/project.js
 * ------------------------------------------------------------
 * /api/v1/projects/* endpoint-ləri üçün Joi sxemləri.
 */

const { Joi, objectId, pagination, searchText } = require("./common");
const { PROJECT_ROLES, PROJECT_STATUS } = require("../models/Project");

/** URL-də yalnız :projectId olan route-lar (GET, DELETE, /stats) */
const projectIdParam = {
  params: Joi.object({ projectId: objectId.required() }),
};

/** /projects/:projectId/members/:userId route-ları */
const memberParams = {
  params: Joi.object({
    projectId: objectId.required(),
    userId: objectId.required(),
  }),
};

// "owner" rolu yalnız layihə yaradılanda verilir, sonradan təyin edilmir
const assignableRole = Joi.string().valid(
  PROJECT_ROLES.MANAGER,
  PROJECT_ROLES.MEMBER,
);

/** GET /projects?page=&limit=&search=&status=&sort= */
const listProjects = {
  query: Joi.object({
    ...pagination,
    search: searchText,
    status: Joi.string().valid(...Object.values(PROJECT_STATUS)), // active | archived
    sort: Joi.string().max(100), // məs. "-updatedAt,name" (utils/pagination → parseSort)
  }),
};

/** POST /projects — { name, description? } */
const createProject = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().max(2000).allow(""), // boş təsvir də olar
  }),
};

/**
 * PATCH /projects/:projectId — { name?, description?, status? }
 * .min(1) — ən azı bir sahə göndərilməlidir (boş {} body mənasızdır)
 */
const updateProject = {
  params: projectIdParam.params,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    description: Joi.string().trim().max(2000).allow(""),
    status: Joi.string().valid(...Object.values(PROJECT_STATUS)),
  }).min(1),
};

/** POST /projects/:projectId/members — { email, role? } (role default: "member") */
const addMember = {
  params: projectIdParam.params,
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().max(254).required(),
    role: assignableRole.default(PROJECT_ROLES.MEMBER),
  }),
};

/** PATCH /projects/:projectId/members/:userId — { role } */
const updateMember = {
  params: memberParams.params,
  body: Joi.object({
    role: assignableRole.required(),
  }),
};

module.exports = {
  projectIdParam,
  memberParams,
  listProjects,
  createProject,
  updateProject,
  addMember,
  updateMember,
};
