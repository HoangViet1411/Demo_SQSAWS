import dynamoose from 'dynamoose';

const isLocal = process.env.USE_LOCALSTACK === 'true' || process.env.IS_OFFLINE === 'true';

if (isLocal) {
  // Use LOCALSTACK_HOSTNAME or AWS_ENDPOINT_URL instead of localhost
  const endpoint = process.env.AWS_ENDPOINT_URL || 
    `http://${process.env.LOCALSTACK_HOSTNAME || 'localhost'}:4566`;
  dynamoose.aws.ddb.local(endpoint);
} else {
  dynamoose.aws.ddb.set(
    new dynamoose.aws.ddb.DynamoDB({
      region: process.env.AWS_REGION || 'us-east-1',
    })
  );
}

export default dynamoose;