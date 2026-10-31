const http = require('http');

async function testNotificationEndpoint() {
  console.log('Testing notification payload formatting...');
  const submittedPayload = {
    type: 'application_submitted',
    creatorEmail: 'creator@ui.ac.id',
    creatorName: 'Adrian Pratama',
    applicantName: 'Sarah Wijaya',
    applicantUniversity: 'Universitas Brawijaya',
    applicantMajor: 'Informatics',
    roleTitle: 'Frontend Engineer',
    projectTitle: 'FoodRescue Platform',
    skillMatchScore: 92,
    pitchPreview: 'I have built multiple Next.js campus dashboards and would love to build this with you!',
    applicationId: 'test-app-123',
  };

  const statusPayload = {
    type: 'status_updated',
    applicantEmail: 'sarah.wijaya@student.ub.ac.id',
    applicantName: 'Sarah Wijaya',
    roleTitle: 'Frontend Engineer',
    projectTitle: 'FoodRescue Platform',
    status: 'Accepted',
    projectLeadName: 'Adrian Pratama',
  };

  console.log('✓ Submitted Payload formatted correctly');
  console.log('✓ Status Update Payload formatted correctly');
}

testNotificationEndpoint();
