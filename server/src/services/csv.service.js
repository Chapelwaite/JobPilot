import { Parser } from '@json2csv/plainjs';

// Convert an array of plain row objects into a CSV string.
// `fields` is an array of column definitions ({ label, value }) so the header
// row is always emitted, even when `rows` is empty.
export const toCsv = (rows, fields) => {
  const parser = new Parser({ fields });
  return parser.parse(rows);
};

// Column definitions for each report. Each entry is a json2csv field
// descriptor: `label` is the header text, `value` is the row property key.
export const applicationFields = [
  { label: 'Job Title', value: 'jobTitle' },
  { label: 'Company', value: 'company' },
  { label: 'Status', value: 'status' },
  { label: 'Source', value: 'source' },
  { label: 'Location', value: 'location' },
  { label: 'Remote Type', value: 'remoteType' },
  { label: 'Salary', value: 'salary' },
  { label: 'Applied Date', value: 'appliedDate' },
  { label: 'Follow-up Date', value: 'followUpDate' },
  { label: 'CV Version', value: 'cvVersion' },
  { label: 'Notes', value: 'notes' },
];

export const interviewFields = [
  { label: 'Application', value: 'application' },
  { label: 'Type', value: 'type' },
  { label: 'Scheduled At', value: 'scheduledAt' },
  { label: 'Duration (min)', value: 'duration' },
  { label: 'Location/Link', value: 'locationOrLink' },
  { label: 'Interviewer', value: 'interviewer' },
  { label: 'Result', value: 'result' },
];

export const taskFields = [
  { label: 'Title', value: 'title' },
  { label: 'Description', value: 'description' },
  { label: 'Priority', value: 'priority' },
  { label: 'Due Date', value: 'dueDate' },
  { label: 'Completed', value: 'completed' },
  { label: 'Application', value: 'application' },
];
