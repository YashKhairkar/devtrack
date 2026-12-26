import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  PRIORITY_RANK,
} from "../constants/issueConstants.js";
import { Issue } from "../models/Issue.js";
import { escapeRegex } from "../utils/regex.js";

function formatIssueDocument(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    category: doc.category,
    priority: doc.priority,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function buildFilterQuery({ search, status, category, priority }) {
  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  return filter;
}

function createZeroCountMap(keys) {
  return Object.fromEntries(keys.map((key) => [key, 0]));
}

function mapFacetCounts(keys, entries = []) {
  const counts = createZeroCountMap(keys);
  for (const entry of entries) {
    if (Object.hasOwn(counts, entry._id)) {
      counts[entry._id] = entry.count;
    }
  }
  return counts;
}

export async function listIssues(query) {
  const filter = buildFilterQuery(query);
  const sortDirection = query.order === "asc" ? 1 : -1;

  if (query.sortBy === "priority") {
    const branches = Object.entries(PRIORITY_RANK).map(([label, rank]) => ({
      case: { $eq: ["$priority", label] },
      then: rank,
    }));

    const docs = await Issue.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches,
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: sortDirection, createdAt: -1 } },
      { $project: { priorityRank: 0, __v: 0 } },
    ]);

    return docs.map(formatIssueDocument);
  }

  const sortSpec =
    query.sortBy === "createdAt"
      ? { createdAt: sortDirection }
      : { [query.sortBy]: sortDirection, createdAt: -1 };

  const docs = await Issue.find(filter).sort(sortSpec);
  return docs.map((doc) => doc.toJSON());
}

export async function getIssueById(id) {
  const issue = await Issue.findById(id);
  return issue ? issue.toJSON() : null;
}

export async function createIssue(payload) {
  const issue = await Issue.create(payload);
  return issue.toJSON();
}

export async function updateIssue(id, updates) {
  const issue = await Issue.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  );
  return issue ? issue.toJSON() : null;
}

export async function deleteIssue(id) {
  const issue = await Issue.findByIdAndDelete(id);
  return issue ? issue.toJSON() : null;
}

export async function getIssueStats() {
  const [result] = await Issue.aggregate([
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              done: {
                $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] },
              },
              openCritical: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$priority", "critical"] },
                        { $ne: ["$status", "done"] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        byCategory: [{ $group: { _id: "$category", count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
      },
    },
  ]);

  const summary = result?.summary?.[0] || {
    total: 0,
    done: 0,
    openCritical: 0,
  };
  const completionRate =
    summary.total === 0 ? 0 : Math.round((summary.done / summary.total) * 100);

  return {
    total: summary.total,
    completionRate,
    openCritical: summary.openCritical,
    byStatus: mapFacetCounts(ISSUE_STATUSES, result?.byStatus),
    byCategory: mapFacetCounts(ISSUE_CATEGORIES, result?.byCategory),
    byPriority: mapFacetCounts(ISSUE_PRIORITIES, result?.byPriority),
  };
}
