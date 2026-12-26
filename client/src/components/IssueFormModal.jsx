import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api/issuesApi.js";
import {
  ISSUE_CATEGORIES,
  ISSUE_LIMITS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from "../constants/issueConstants.js";
import {
  mapServerValidationErrors,
  validateIssueForm,
} from "../utils/validation.js";
import { CloseIcon } from "./Icons.jsx";

function getInitialValues(issue) {
  if (issue) {
    return {
      title: issue.title || "",
      description: issue.description || "",
      category: issue.category || "task",
      priority: issue.priority || "medium",
      status: issue.status || "todo",
    };
  }
  return {
    title: "",
    description: "",
    category: "task",
    priority: "medium",
    status: "todo",
  };
}

export function IssueFormModal({ issue, onSubmit, onClose }) {
  const isEditing = Boolean(issue);
  const [values, setValues] = useState(() => getInitialValues(issue));
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, submitting]);

  function handleChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const clientErrors = validateIssueForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        priority: values.priority,
        status: values.status,
      });
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.details?.length > 0) {
        setFieldErrors(mapServerValidationErrors(error.details));
      }
      setSubmitError(
        error.message || "Could not save the issue. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-form-title"
      >
        <header className="modal-header">
          <div>
            <h2 id="issue-form-title" className="modal-title">
              {isEditing ? "Edit Issue" : "New Issue"}
            </h2>
            <p className="modal-subtitle">
              {isEditing
                ? "Update issue details, classification, or workflow status."
                : "Capture a bug, feature request, or development task."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {submitError && (
              <div className="banner banner-error" role="alert">
                <span>{submitError}</span>
              </div>
            )}

            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="issue-title" className="form-label">
                  Title <span aria-hidden="true">*</span>
                </label>
                <span className="char-count">
                  {values.title.trim().length}/{ISSUE_LIMITS.titleMax}
                </span>
              </div>
              <input
                ref={titleRef}
                id="issue-title"
                type="text"
                className={`input ${fieldErrors.title ? "input-error" : ""}`}
                placeholder="Concise summary of the issue"
                value={values.title}
                maxLength={ISSUE_LIMITS.titleMax}
                disabled={submitting}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={
                  fieldErrors.title ? "issue-title-error" : undefined
                }
                onChange={(event) => handleChange("title", event.target.value)}
              />
              {fieldErrors.title && (
                <p id="issue-title-error" className="field-error" role="alert">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="issue-description" className="form-label">
                  Description
                </label>
                <span className="char-count">
                  {values.description.length}/{ISSUE_LIMITS.descriptionMax}
                </span>
              </div>
              <textarea
                id="issue-description"
                className={`textarea ${fieldErrors.description ? "input-error" : ""}`}
                placeholder="Steps to reproduce, context, or expected outcome (optional)"
                value={values.description}
                maxLength={ISSUE_LIMITS.descriptionMax}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={
                  fieldErrors.description
                    ? "issue-description-error"
                    : undefined
                }
                onChange={(event) =>
                  handleChange("description", event.target.value)
                }
              />
              {fieldErrors.description && (
                <p
                  id="issue-description-error"
                  className="field-error"
                  role="alert"
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div className="form-row-3">
              <div className="form-field">
                <label htmlFor="issue-category" className="form-label">
                  Category
                </label>
                <select
                  id="issue-category"
                  className={`select ${fieldErrors.category ? "input-error" : ""}`}
                  value={values.category}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.category)}
                  onChange={(event) =>
                    handleChange("category", event.target.value)
                  }
                >
                  {ISSUE_CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <p className="field-error" role="alert">
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="issue-priority" className="form-label">
                  Priority
                </label>
                <select
                  id="issue-priority"
                  className={`select ${fieldErrors.priority ? "input-error" : ""}`}
                  value={values.priority}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.priority)}
                  onChange={(event) =>
                    handleChange("priority", event.target.value)
                  }
                >
                  {ISSUE_PRIORITIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.priority && (
                  <p className="field-error" role="alert">
                    {fieldErrors.priority}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="issue-status" className="form-label">
                  Status
                </label>
                <select
                  id="issue-status"
                  className={`select ${fieldErrors.status ? "input-error" : ""}`}
                  value={values.status}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.status)}
                  onChange={(event) =>
                    handleChange("status", event.target.value)
                  }
                >
                  {ISSUE_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.status && (
                  <p className="field-error" role="alert">
                    {fieldErrors.status}
                  </p>
                )}
              </div>
            </div>
          </div>

          <footer className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Issue"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
