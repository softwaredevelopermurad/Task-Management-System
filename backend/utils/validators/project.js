"use strict";

const { Joi, objectId, pagination, searchText } = require("./common");
const { PROJECT_ROLES, PROJECT_STATUS } = require("../../models/Project");

const projectIdParam = {
  params: Joi.object({ projectId: objectId.required() }),
};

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

const listProjects = {
  query: Joi.object({
    ...pagination,
    search: searchText,
    status: Joi.string().valid(...Object.values(PROJECT_STATUS)),
    sort: Joi.string().max(100),
  }),
};

const createProject = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().max(2000).allow(""),
  }),
};

const updateProject = {
  params: projectIdParam.params,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    description: Joi.string().trim().max(2000).allow(""),
    status: Joi.string().valid(...Object.values(PROJECT_STATUS)),
  }).min(1),
};

const addMember = {
  params: projectIdParam.params,
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().max(254).required(),
    role: assignableRole.default(PROJECT_ROLES.MEMBER),
  }),
};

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
