/**
 * Script để tự động tạo stage cho API Gateway nếu thiếu
 * Chạy script này sau khi deploy nếu gặp lỗi 404
 */

const { APIGatewayClient, GetRestApisCommand, GetStagesCommand, CreateDeploymentCommand } = require('@aws-sdk/client-api-gateway');

const REGION = process.env.AWS_REGION || 'us-east-1';
const STAGE = process.env.STAGE || 'local';
// Tự động detect LocalStack - mặc định dùng LocalStack cho project này
const USE_LOCALSTACK = 
  process.env.USE_LOCALSTACK !== 'false' && (
    process.env.USE_LOCALSTACK === 'true' || 
    process.env.USE_LOCALSTACK === '1' ||
    !!process.env.LOCALSTACK_HOSTNAME ||
    !!process.env.AWS_ENDPOINT_URL ||
    true // Mặc định dùng LocalStack cho order-processing-system
  );
const ENDPOINT = process.env.AWS_ENDPOINT_URL || 'http://localhost:4566';

const client = new APIGatewayClient({
  region: REGION,
  ...(USE_LOCALSTACK && {
    endpoint: ENDPOINT,
    credentials: {
      accessKeyId: 'test',
      secretAccessKey: 'test',
    },
  }),
});

async function fixApiGatewayStage() {
  try {
    console.log('🔍 Đang tìm API Gateway...\n');

    // Lấy danh sách API Gateway
    const getRestApisCommand = new GetRestApisCommand({});
    const restApisResponse = await client.send(getRestApisCommand);

    // Tìm API Gateway có tên chứa service name
    const api = restApisResponse.items?.find(a => 
      a.name?.includes('order-processing-system')
    );

    if (!api) {
      console.error('❌ Không tìm thấy API Gateway');
      process.exit(1);
    }

    console.log(`✅ Tìm thấy API Gateway: ${api.id} (${api.name})\n`);

    // Kiểm tra stage
    const getStagesCommand = new GetStagesCommand({
      restApiId: api.id,
    });
    const stagesResponse = await client.send(getStagesCommand);
    const stages = stagesResponse.item || [];

    const stageExists = stages.some(s => s.stageName === STAGE);

    if (stageExists) {
      console.log(`✅ Stage "${STAGE}" đã tồn tại`);
      const stage = stages.find(s => s.stageName === STAGE);
      console.log(`   Deployment ID: ${stage.deploymentId}`);
      console.log(`   Created: ${stage.createdDate}`);
    } else {
      console.log(`⚠️  Stage "${STAGE}" chưa tồn tại, đang tạo...\n`);

      // Tạo deployment và stage
      const createDeploymentCommand = new CreateDeploymentCommand({
        restApiId: api.id,
        stageName: STAGE,
        description: `Deployment for stage ${STAGE} created by fix script`,
      });

      const deployment = await client.send(createDeploymentCommand);
      console.log(`✅ Đã tạo stage "${STAGE}" với deployment ID: ${deployment.id}`);
    }

    console.log(`\n📡 Base URL:`);
    console.log(`   http://localhost:4566/restapis/${api.id}/${STAGE}/_user_request_`);
    console.log(`\n🔗 Các endpoints:`);
    console.log(`   POST   http://localhost:4566/restapis/${api.id}/${STAGE}/_user_request_/orders`);
    console.log(`   GET    http://localhost:4566/restapis/${api.id}/${STAGE}/_user_request_/admin/dlq/messages`);
    console.log(`   POST   http://localhost:4566/restapis/${api.id}/${STAGE}/_user_request_/admin/dlq/replay/{receiptHandle}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
    process.exit(1);
  }
}

fixApiGatewayStage();

