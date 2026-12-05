import React from 'react';

const STATUS_STYLES = {
  Resolved: 'text-[#16A34A] bg-[#E8F5F3]',
  Found: 'text-[#16A34A] bg-[#E8F5F3]',
  Returned: 'text-[#16A34A] bg-[#E8F5F3]',
  Approved: 'text-[#16A34A] bg-[#E8F5F3]',
  Active: 'text-[#299D91] bg-[#E8F5F3]',
  Completed: 'text-[#525256] bg-[#F4F5F7]',
  'In Progress': 'text-[#0057A8] bg-[#EFF6FF]',
  Matched: 'text-[#0057A8] bg-[#EFF6FF]',
  Pending: 'text-[#D97706] bg-[#FEF3C7]',
  Submitted: 'text-[#D97706] bg-[#FEF3C7]',
  Urgent: 'text-[#DC2626] bg-[#FEE2E2]',
  High: 'text-[#DC2626] bg-[#FEE2E2]',
  Medium: 'text-[#D97706] bg-[#FEF3C7]',
  Low: 'text-[#525256] bg-[#F4F5F7]',
  lost: 'text-[#DC2626] bg-[#FEE2E2]',
  found: 'text-[#299D91] bg-[#E8F5F3]',
};

export default function StatusBadge({ label }) {
  const style = STATUS_STYLES[label] || 'text-[#525256] bg-[#F4F5F7]';
  const display = label === 'lost' ? 'Lost' : label === 'found' ? 'Found' : label;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${style}`}
    >
      {display}
    </span>
  );
}
