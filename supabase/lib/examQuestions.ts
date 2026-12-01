export async function countApproved(base44, imageId) {
  return base44.entities.Pin.count({ image_id: imageId, status: 'approved' });
}

// Refreshes the approved-question count on a specimen and the stored total on every
// paper that includes it. `knownApproved` is passed straight from the save operation so
// the count never depends on read-after-write timing.
export async function syncQuestionCounts(base44, imageId, knownApproved) {
  const approved = typeof knownApproved === 'number' ? knownApproved : await countApproved(base44, imageId);
  await base44.entities.AnatomicalImage.update(imageId, { pin_count: approved });

  const paperPage = await base44.entities.PracticalExam.filter({ image_ids: { $in: [imageId] } }, { limit: 100 });
  if (!paperPage.items.length) return approved;
  const otherIds = [...new Set(paperPage.items.flatMap((paper) => paper.image_ids || []))].filter((id) => id !== imageId);
  const others = new Map(await Promise.all(otherIds.map(async (id) => [id, await countApproved(base44, id)])));
  await base44.entities.PracticalExam.bulkUpdate(paperPage.items.map((paper) => {
    const questionCount = (paper.image_ids || []).reduce((sum, id) => sum + (id === imageId ? approved : others.get(id) || 0), 0);
    return { id: paper.id, question_count: questionCount, ...(questionCount ? {} : { status: 'draft' }) };
  }));
  return approved;
}
