// Concept diagrams shown under the explanation in lessons and practice (never in mock exams,
// which stay text-only like the real exam). About 50 diagrams cover the main topics; each
// question gets the first one whose rule matches its text and right answer, and the box
// that matches the right answer is highlighted.
//
// A diagram is drawn on a 320-wide canvas: groups (dashed or solid containers), nodes
// (boxes with an optional icon and a colour category) and edges (arrows between nodes, or
// free lines). Labels are either one string or [English, Thai].
(() => {
  const W = 320;
  // node: [id, x, y, w, h, label, category, icon, highlightRegex]
  const N = (id, x, y, w, h, t, c = 'plain', i = '', m = null) => ({ id, x, y, w, h, t, c, i, m });
  // group: [x, y, w, h, label, style, highlightRegex]
  const G = (x, y, w, h, t, s = 'dash', m = null) => ({ x, y, w, h, t, s, m });
  // edge between nodes: [from, to, label, options]  options: { dash, both, none }
  const E = (a, b, t = '', o = {}) => ({ a, b, t, o });

  const D = {
    global: { h: 150, cap: ['A Region has several isolated Availability Zones (each one or more data centers). Edge locations sit close to users for caching.', 'Region หนึ่งมีหลาย Availability Zone ที่แยกกัน (แต่ละ AZ มีดาต้าเซ็นเตอร์หนึ่งแห่งขึ้นไป) ส่วน edge location อยู่ใกล้ผู้ใช้เพื่อแคชคอนเทนต์'],
      groups: [G(6, 8, 230, 134, ['AWS Region', 'AWS Region'], 'solid', /\bregion\b/i), G(14, 28, 68, 104, 'AZ a', 'dash', /availability zone|\bAZ\b/i), G(88, 28, 68, 104, 'AZ b', 'dash', /availability zone|\bAZ\b/i), G(162, 28, 68, 104, 'AZ c', 'dash', /availability zone|\bAZ\b/i)],
      nodes: [N('d1', 20, 62, 56, 40, ['Data\ncenters', 'ดาต้า\nเซ็นเตอร์'], 'compute', 'server'), N('d2', 94, 62, 56, 40, ['Data\ncenters', 'ดาต้า\nเซ็นเตอร์'], 'compute', 'server'), N('d3', 168, 62, 56, 40, ['Data\ncenters', 'ดาต้า\nเซ็นเตอร์'], 'compute', 'server'),
        N('e1', 246, 22, 68, 40, 'Edge\nlocation', 'net', 'globe', /edge location|cloudfront|local zone|outposts/i), N('e2', 246, 90, 68, 40, 'Edge\nlocation', 'net', 'globe', /edge location|cloudfront/i)],
      edges: [] },

    shared: { h: 150, cap: ['You secure what you put in the cloud; AWS secures the cloud itself. Managed services move more of the work to AWS.', 'คุณดูแลความปลอดภัยของสิ่งที่นำขึ้นคลาวด์ ส่วน AWS ดูแลตัวคลาวด์ บริการแบบ managed ย้ายงานไปให้ AWS มากขึ้น'],
      groups: [G(6, 6, 308, 64, ['Customer: security IN the cloud', 'ลูกค้า: ความปลอดภัยในคลาวด์'], 'solid', /customer/i), G(6, 80, 308, 64, ['AWS: security OF the cloud', 'AWS: ความปลอดภัยของคลาวด์'], 'solid', /^(the )?aws$/i)],
      nodes: [N('c1', 14, 28, 68, 34, ['Data &\nencryption', 'ข้อมูล &\nการเข้ารหัส'], 'sec', '', /data|encrypt/i), N('c2', 88, 28, 68, 34, ['IAM users\n& access', 'IAM และ\nสิทธิ์'], 'sec', '', /\biam\b|access|permission/i),
        N('c3', 162, 28, 68, 34, ['Guest OS\npatching', 'แพตช์ OS\nบน EC2'], 'sec', '', /patch|guest|operating system/i), N('c4', 236, 28, 70, 34, ['Security\ngroups', 'Security\ngroups'], 'sec', '', /security group|firewall/i),
        N('a1', 14, 102, 68, 34, ['Physical\ndata centers', 'ศูนย์ข้อมูล\nทางกายภาพ'], 'plain', '', /physical|data cent|facilit/i), N('a2', 88, 102, 68, 34, ['Hardware', 'ฮาร์ดแวร์'], 'plain', '', /hardware/i),
        N('a3', 162, 102, 68, 34, ['Global\nnetwork', 'เครือข่าย\nทั่วโลก'], 'plain', '', /network infra/i), N('a4', 236, 102, 70, 34, ['Hypervisor', 'Hypervisor'], 'plain', '', /hypervisor|virtuali/i)],
      edges: [] },

    vpc: { h: 178, cap: ['Instances in a private subnet reach the internet through a NAT gateway in a public subnet. Nothing on the internet can connect in.', 'instance ใน subnet ส่วนตัวออกอินเทอร์เน็ตผ่าน NAT gateway ใน subnet สาธารณะ และจากอินเทอร์เน็ตเชื่อมต่อเข้ามาไม่ได้'],
      groups: [G(6, 40, 308, 132, 'VPC', 'solid', /^(amazon )?vpc$/i), G(14, 86, 144, 78, ['Public subnet', 'Subnet สาธารณะ'], 'dash', /public subnet/i), G(164, 86, 142, 78, ['Private subnet', 'Subnet ส่วนตัว'], 'dash', /private subnet/i)],
      nodes: [N('inet', 116, 4, 88, 26, ['Internet', 'อินเทอร์เน็ต'], 'user', 'globe'), N('igw', 108, 50, 104, 26, 'Internet gateway', 'net', '', /internet gateway|egress-only/i),
        N('nat', 26, 114, 100, 36, 'NAT gateway', 'net', '', /\bnat\b/i), N('ec2', 190, 114, 106, 36, ['EC2\n(no public IP)', 'EC2\n(ไม่มี IP สาธารณะ)'], 'compute', 'server')],
      edges: [E('ec2', 'nat', ['outbound', 'ขาออก']), E('nat', 'igw'), E('igw', 'inet', '', { both: true })] },

    sgnacl: { h: 150, cap: ['Security groups remember connections, so replies are allowed automatically. Network ACLs don’t: return traffic needs its own rule.', 'Security group จำการเชื่อมต่อ จึงอนุญาตการตอบกลับให้อัตโนมัติ ส่วน network ACL ไม่จำ ทราฟฟิกขากลับต้องมีกฎของตัวเอง'],
      groups: [G(6, 6, 308, 138, 'Subnet', 'solid')],
      nodes: [N('nacl', 14, 26, 292, 32, ['Network ACL · stateless · allow + deny · whole subnet', 'Network ACL · stateless · allow + deny · ทั้ง subnet'], 'sec', 'shield', /network acl|\bnacl/i),
        N('sg', 22, 74, 136, 58, ['Security group\nstateful · allow only\nper instance', 'Security group\nstateful · allow อย่างเดียว\nต่อ instance'], 'sec', 'shield', /security group/i),
        N('ec2', 196, 86, 100, 36, ['EC2 instance', 'EC2 instance'], 'compute', 'server')],
      edges: [E('sg', 'ec2', ['protects', 'ป้องกัน'], { dash: true })] },

    endpoint: { h: 124, cap: ['A VPC endpoint keeps traffic to AWS services on the AWS network: no NAT gateway or internet gateway needed.', 'VPC endpoint ทำให้ทราฟฟิกไปยังบริการ AWS อยู่ในเครือข่าย AWS ไม่ต้องใช้ NAT gateway หรือ internet gateway'],
      groups: [G(6, 6, 206, 112, 'VPC', 'solid'), G(14, 26, 190, 84, ['Private subnet', 'Subnet ส่วนตัว'])],
      nodes: [N('ec2', 24, 52, 70, 36, 'EC2', 'compute', 'server'), N('gwe', 112, 46, 84, 48, ['VPC endpoint\n(gateway or\ninterface)', 'VPC endpoint\n(gateway หรือ\ninterface)'], 'net', '', /endpoint|privatelink/i),
        N('s3', 232, 16, 82, 34, 'Amazon S3', 'storage', 'inbox'), N('ddb', 232, 74, 82, 34, 'DynamoDB', 'db', 'database')],
      edges: [E('ec2', 'gwe'), E('gwe', 's3'), E('gwe', 'ddb')] },

    hybrid: { h: 150, cap: ['Direct Connect is a dedicated private line: steady speed, not encrypted by default. A Site-to-Site VPN is encrypted and runs over the internet.', 'Direct Connect เป็นสายส่วนตัวเฉพาะ ความเร็วสม่ำเสมอ ไม่เข้ารหัสโดยค่าเริ่มต้น ส่วน Site-to-Site VPN เข้ารหัสและวิ่งผ่านอินเทอร์เน็ต'],
      groups: [],
      nodes: [N('onp', 6, 55, 82, 40, ['On-premises\ndata center', 'ดาต้าเซ็นเตอร์\nในองค์กร'], 'user', 'server'), N('vpc', 234, 55, 80, 40, ['AWS VPC', 'AWS VPC'], 'net', 'cloud'),
        N('dx', 116, 6, 90, 36, 'Direct Connect', 'net', '', /direct connect/i), N('vpn', 116, 108, 90, 36, 'Site-to-Site VPN', 'sec', 'lock', /\bvpn\b/i)],
      edges: [E('onp', 'dx', ['private line', 'สายส่วนตัว'], { at: [56, 44] }), E('dx', 'vpc'), E('onp', 'vpn', ['internet', 'อินเทอร์เน็ต'], { at: [56, 112] }), E('vpn', 'vpc', ['encrypted', 'เข้ารหัส'], { at: [266, 112] })] },

    tgw: { h: 136, cap: ['One hub connects many VPCs and on-premises networks. VPC peering links exactly two VPCs and doesn’t pass traffic on.', 'ศูนย์กลางเดียวเชื่อมหลาย VPC และเครือข่ายในองค์กร ส่วน VPC peering เชื่อมได้แค่สอง VPC และไม่ส่งต่อทราฟฟิก'],
      groups: [],
      nodes: [N('tgw', 114, 48, 92, 40, 'Transit Gateway', 'net', '', /transit gateway/i), N('v1', 6, 8, 84, 30, 'VPC A', 'net', 'cloud'), N('v2', 6, 98, 84, 30, 'VPC B', 'net', 'cloud'),
        N('v3', 230, 8, 84, 30, 'VPC C', 'net', 'cloud'), N('v4', 230, 98, 84, 30, ['On-premises', 'ในองค์กร'], 'user', 'server')],
      edges: [E('v1', 'tgw', '', { both: true }), E('v2', 'tgw', '', { both: true }), E('v3', 'tgw', '', { both: true }), E('v4', 'tgw', '', { both: true })] },

    cdn: { h: 112, cap: ['Users get cached copies from a nearby edge location. CloudFront only goes back to the origin when it doesn’t have the file yet.', 'ผู้ใช้ได้สำเนาที่แคชไว้จาก edge location ใกล้ๆ CloudFront จะไปขอจาก origin เฉพาะเมื่อยังไม่มีไฟล์นั้น'],
      groups: [],
      nodes: [N('u', 6, 44, 64, 34, ['Users\nworldwide', 'ผู้ใช้\nทั่วโลก'], 'user', 'user'), N('cf', 106, 36, 104, 50, ['CloudFront\nedge location\n(cache)', 'CloudFront\nedge location\n(แคช)'], 'net', 'globe', /cloudfront|edge|cach/i),
        N('o', 244, 40, 70, 42, ['Origin\nS3 or ALB', 'Origin\nS3 หรือ ALB'], 'storage', 'inbox', /origin|^(amazon )?s3\b/i)],
      edges: [E('u', 'cf', ['nearby', 'ใกล้'], { at: [88, 30] }), E('cf', 'o', ['on a miss', 'เมื่อไม่มีในแคช'], { at: [232, 30] })] },

    route53: { h: 134, cap: ['Route 53 answers DNS questions using a routing policy: failover, latency, weighted, geolocation and more, with health checks.', 'Route 53 ตอบ DNS ตาม routing policy เช่น failover, latency, weighted, geolocation โดยใช้ health check ร่วมด้วย'],
      groups: [],
      nodes: [N('u', 6, 48, 60, 36, ['Users', 'ผู้ใช้'], 'user', 'user'), N('r53', 90, 44, 96, 44, ['Route 53\nrouting policy', 'Route 53\nrouting policy'], 'net', 'globe', /route 53|routing|dns/i),
        N('p', 218, 8, 96, 42, ['Region 1\nhealthy ✓', 'Region 1\nปกติ ✓'], 'compute', 'server', /primary|latency/i), N('s', 218, 84, 96, 42, ['Region 2\nbackup', 'Region 2\nสำรอง'], 'compute', 'server', /secondary|failover/i)],
      edges: [E('u', 'r53'), E('r53', 'p', ['health check', 'health check'], { at: [150, 34] }), E('r53', 's', '', { dash: true })] },

    haweb: { h: 160, cap: ['The load balancer only sends traffic to healthy instances. If an AZ fails, Auto Scaling launches replacements in the other AZ.', 'Load balancer ส่งทราฟฟิกไปเฉพาะ instance ที่ปกติ ถ้า AZ หนึ่งล่ม Auto Scaling จะสร้าง instance ใหม่ในอีก AZ'],
      groups: [G(6, 82, 308, 72, 'Auto Scaling group', 'solid', /auto scaling/i), G(14, 100, 142, 48, 'AZ a'), G(164, 100, 142, 48, 'AZ b')],
      nodes: [N('u', 116, 2, 88, 26, ['Users', 'ผู้ใช้'], 'user', 'user'), N('lb', 104, 40, 112, 30, ['Load balancer', 'Load balancer'], 'net', 'activity', /load balanc|\balb\b|\bnlb\b|\belb\b|health check/i),
        N('e1', 30, 118, 52, 24, 'EC2', 'compute'), N('e2', 92, 118, 52, 24, 'EC2', 'compute'), N('e3', 180, 118, 52, 24, 'EC2', 'compute'), N('e4', 242, 118, 52, 24, 'EC2', 'compute')],
      edges: [E('u', 'lb'), E('lb', 'e1'), E('lb', 'e2'), E('lb', 'e3'), E('lb', 'e4')] },

    rds: { h: 134, cap: ['Multi-AZ = automatic failover, for availability. Read replicas = extra read capacity, and can sit in another Region.', 'Multi-AZ = สลับไปตัวสำรองอัตโนมัติ เพื่อความพร้อมใช้งาน ส่วน read replica = เพิ่มความสามารถในการอ่าน และอยู่อีก Region ได้'],
      groups: [G(6, 6, 150, 122, 'AZ a'), G(164, 6, 150, 122, 'AZ b')],
      nodes: [N('pri', 18, 28, 126, 40, ['Primary DB\nreads + writes', 'DB หลัก\nอ่าน + เขียน'], 'db', 'database', /primary/i),
        N('stb', 176, 28, 126, 40, ['Standby (Multi-AZ)\nno reads', 'Standby (Multi-AZ)\nไม่รับการอ่าน'], 'db', 'database', /multi-az|standby|failover/i),
        N('rr', 176, 80, 126, 40, ['Read replica\nreads only', 'Read replica\nอ่านอย่างเดียว'], 'db', 'database', /read replica|aurora replica/i)],
      edges: [E('pri', 'stb', ['sync', 'sync']), E('pri', 'rr', ['async', 'async'], { dash: true })] },

    cache: { h: 112, cap: ['Repeated reads are served from memory in microseconds, so the database does far less work.', 'การอ่านซ้ำๆ ได้จากหน่วยความจำในระดับไมโครวินาที ฐานข้อมูลจึงทำงานน้อยลงมาก'],
      groups: [],
      nodes: [N('app', 6, 38, 74, 36, ['App', 'แอป'], 'compute', 'server'), N('c', 128, 6, 112, 42, ['Cache in memory\nElastiCache / DAX', 'แคชในหน่วยความจำ\nElastiCache / DAX'], 'db', 'bolt', /elasticache|\bdax\b|cach|redis|valkey|memcached/i),
        N('db', 128, 66, 112, 40, ['Database', 'ฐานข้อมูล'], 'db', 'database', /^(amazon )?(rds|aurora)\b/i)],
      edges: [E('app', 'c', ['1. check here', '1. ดูที่นี่ก่อน'], { at: [62, 26] }), E('app', 'db', ['2. on a miss', '2. ถ้าไม่มี'], { dash: true, at: [98, 96] })] },

    sqs: { h: 126, cap: ['The queue absorbs traffic spikes so nothing is lost, and consumers work at their own pace. Messages that keep failing go to a dead-letter queue.', 'คิวรับปริมาณที่พุ่งขึ้นไว้ ไม่มีอะไรหาย ผู้ประมวลผลทำงานตามจังหวะของตัวเอง ข้อความที่ล้มเหลวซ้ำๆ จะไปอยู่ใน dead-letter queue'],
      groups: [],
      nodes: [N('p', 6, 30, 74, 40, ['Producers\n(web tier)', 'ผู้ส่ง\n(เว็บ)'], 'compute', 'server'), N('q', 108, 26, 104, 48, ['SQS queue\nholds messages', 'คิว SQS\nพักข้อความ'], 'int', 'inbox', /\bsqs\b|queue/i),
        N('c', 240, 30, 74, 40, ['Consumers\n(scale out)', 'ผู้ประมวลผล\n(ขยายได้)'], 'compute', 'server'), N('dlq', 108, 94, 104, 26, 'Dead-letter queue', 'int', '', /dead-letter|\bdlq\b/i)],
      edges: [E('p', 'q'), E('q', 'c'), E('q', 'dlq', '', { dash: true })] },

    fanout: { h: 134, cap: ['Each message published to the topic is copied to every subscriber, so each system processes it on its own.', 'ข้อความที่ส่งเข้า topic จะถูกคัดลอกไปยังผู้สมัครรับทุกราย แต่ละระบบจึงประมวลผลแยกกันได้'],
      groups: [],
      nodes: [N('pub', 6, 48, 70, 38, ['Publisher', 'ผู้ส่ง'], 'compute', 'server'), N('t', 104, 44, 88, 46, 'SNS topic', 'int', 'bell', /\bsns\b|fan-?out|topic|pub\/sub/i),
        N('a', 224, 6, 90, 30, 'SQS queue A', 'int'), N('b', 224, 52, 90, 30, 'SQS queue B', 'int'), N('c', 224, 98, 90, 30, ['Email / Lambda', 'อีเมล / Lambda'], 'int')],
      edges: [E('pub', 't'), E('t', 'a'), E('t', 'b'), E('t', 'c')] },

    event: { h: 104, cap: ['Nothing runs until an event happens, and you pay only while the code runs.', 'ไม่มีอะไรทำงานจนกว่าจะมี event และจ่ายเงินเฉพาะตอนที่โค้ดทำงาน'],
      groups: [],
      nodes: [N('src', 6, 30, 70, 44, ['Event\ne.g. S3 upload', 'Event\nเช่น อัปโหลด\nไฟล์ S3'], 'storage', 'inbox', /event notification|s3 event/i), N('eb', 88, 30, 76, 44, ['EventBridge\nrule', 'EventBridge\nrule'], 'int', 'activity', /eventbridge|scheduler|cron/i),
        N('fn', 176, 30, 66, 44, 'Lambda', 'compute', 'bolt', /lambda|serverless|function/i), N('db', 254, 30, 60, 44, ['DynamoDB', 'DynamoDB'], 'db')],
      edges: [E('src', 'eb'), E('eb', 'fn'), E('fn', 'db')] },

    storage3: { h: 130, cap: ['Block = a disk for one instance. File = a shared folder for many. Object = files reached over an API from anywhere. Instance store is a temporary disk lost when the instance stops.', 'Block = ดิสก์ของ instance เดียว, File = โฟลเดอร์ที่ใช้ร่วมกันหลายเครื่อง, Object = ไฟล์ที่เข้าถึงผ่าน API จากที่ไหนก็ได้ ส่วน instance store เป็นดิสก์ชั่วคราวที่หายเมื่อ instance หยุด'],
      groups: [],
      nodes: [N('ebs', 6, 6, 98, 42, ['EBS · block\none instance', 'EBS · block\ninstance เดียว'], 'storage', '', /\bebs\b|block|io2|gp3|gp2|st1|sc1|instance store/i),
        N('efs', 111, 6, 98, 42, ['EFS / FSx · file\nmany instances', 'EFS / FSx · file\nหลาย instance'], 'storage', '', /\befs\b|\bfsx\b|file system|nfs|smb/i),
        N('s3', 216, 6, 98, 42, ['S3 · object\nany app, via API', 'S3 · object\nทุกแอปผ่าน API'], 'storage', 'inbox', /^(amazon )?s3$|object storage/i),
        N('i1', 29, 88, 52, 28, 'EC2', 'compute'), N('i2', 113, 88, 28, 28, 'EC2', 'compute'), N('i3', 146, 88, 28, 28, 'EC2', 'compute'), N('i4', 179, 88, 28, 28, 'EC2', 'compute'),
        N('ap', 228, 88, 74, 28, ['Apps, users', 'แอป, ผู้ใช้'], 'user')],
      edges: [E('ebs', 'i1'), E('efs', 'i2'), E('efs', 'i3'), E('efs', 'i4'), E('s3', 'ap', 'API')] },

    s3classes: { h: 186, cap: ['Lower in the list = cheaper to store but slower or costlier to read. Lifecycle rules move objects down as they age.', 'ยิ่งอยู่ล่าง ยิ่งเก็บถูกแต่เรียกอ่านช้าหรือแพงขึ้น Lifecycle rule ย้ายอ็อบเจกต์ลงไปตามอายุ'],
      groups: [],
      nodes: [
        N('a', 6, 4, 308, 22, ['S3 Standard · frequent use · milliseconds', 'S3 Standard · ใช้บ่อย · มิลลิวินาที'], 'storage', '', /^(amazon )?s3 standard$/i),
        N('b', 6, 30, 308, 22, ['Intelligent-Tiering · moves objects for you', 'Intelligent-Tiering · ย้ายชั้นให้เอง'], 'storage', '', /intelligent-tiering/i),
        N('c', 6, 56, 308, 22, ['Standard-IA · monthly use · retrieval fee', 'Standard-IA · ใช้เดือนละครั้ง · มีค่าเรียกคืน'], 'storage', '', /standard-ia|standard-infrequent/i),
        N('d', 6, 82, 308, 22, ['One Zone-IA · one AZ only · re-creatable data', 'One Zone-IA · AZ เดียว · ข้อมูลที่สร้างใหม่ได้'], 'storage', '', /one zone/i),
        N('e', 6, 108, 308, 22, ['Glacier Instant Retrieval · quarterly · milliseconds', 'Glacier Instant Retrieval · รายไตรมาส · มิลลิวินาที'], 'storage', '', /glacier instant/i),
        N('f', 6, 134, 308, 22, ['Glacier Flexible Retrieval · minutes to hours', 'Glacier Flexible Retrieval · นาทีถึงชั่วโมง'], 'storage', '', /glacier flexible/i),
        N('g', 6, 160, 308, 22, ['Glacier Deep Archive · up to 12 hours · cheapest', 'Glacier Deep Archive · ถึง 12 ชั่วโมง · ถูกที่สุด'], 'storage', '', /deep archive/i)],
      edges: [] },

    dr: { h: 112, cap: ['From left to right: faster recovery (lower RTO and RPO), but more cost because more is running all the time.', 'จากซ้ายไปขวา: กู้คืนเร็วขึ้น (RTO และ RPO ต่ำลง) แต่แพงขึ้น เพราะมีระบบรันอยู่ตลอดมากขึ้น'],
      groups: [],
      nodes: [N('b', 6, 8, 72, 44, ['Backup &\nrestore', 'Backup &\nrestore'], 'plain', '', /backup and restore|backup & restore/i), N('p', 85, 8, 72, 44, ['Pilot\nlight', 'Pilot\nlight'], 'plain', '', /pilot light/i),
        N('w', 164, 8, 72, 44, ['Warm\nstandby', 'Warm\nstandby'], 'plain', '', /warm standby/i), N('a', 243, 8, 71, 44, ['Multi-site\nactive/active', 'Multi-site\nactive/active'], 'plain', '', /active\/active|multi-site/i)],
      lines: [{ x1: 10, y1: 76, x2: 310, y2: 76, t: ['hours down, $  →  seconds down, $$$$', 'หยุดหลายชั่วโมง $  →  หยุดไม่กี่วินาที $$$$'] }],
      edges: [] },

    role: { h: 176, cap: ['A role hands out temporary credentials that expire on their own, so there are no long-term keys to leak.', 'Role ให้ข้อมูลล็อกอินชั่วคราวที่หมดอายุเอง จึงไม่มีคีย์ระยะยาวให้รั่วไหล'],
      groups: [],
      nodes: [N('who', 80, 4, 160, 34, ['EC2, Lambda\nor a person', 'EC2, Lambda\nหรือผู้ใช้'], 'compute', 'server'),
        N('r', 80, 62, 160, 48, ['IAM role\ntemporary credentials\nfrom STS', 'IAM role\nข้อมูลล็อกอินชั่วคราว\nจาก STS'], 'sec', 'key', /iam role|role|assume|\bsts\b|instance profile|temporary|federat|identity pool/i),
        N('res', 80, 136, 160, 34, ['S3, DynamoDB,\nother services', 'S3, DynamoDB,\nบริการอื่น'], 'storage')],
      edges: [E('who', 'r', ['assumes', 'assume']), E('r', 'res', ['allowed actions', 'ทำตามสิทธิ์'])] },

    kms: { h: 122, cap: ['Envelope encryption: data is encrypted locally with a data key, and KMS only protects that small key. KMS keys never leave KMS.', 'Envelope encryption: เข้ารหัสข้อมูลในเครื่องด้วย data key แล้ว KMS ปกป้องเฉพาะคีย์เล็กๆ นั้น KMS key ไม่เคยออกจาก KMS'],
      groups: [],
      nodes: [N('k', 6, 40, 84, 42, ['KMS key\nstays in KMS', 'KMS key\nอยู่ใน KMS'], 'sec', 'key', /\bkms\b|customer managed|cmk|key policy|rotation/i),
        N('dk', 118, 6, 86, 36, 'Data key', 'sec', 'key', /data key|envelope|generatedatakey/i), N('edk', 118, 80, 86, 36, ['Encrypted\ndata key', 'Data key\nที่เข้ารหัส'], 'sec'),
        N('d', 232, 40, 82, 42, ['Your data\n(encrypted)', 'ข้อมูลของคุณ\n(เข้ารหัส)'], 'storage', 'inbox')],
      edges: [E('k', 'dk', ['creates', 'สร้าง'], { at: [56, 30] }), E('k', 'edk', ['wraps', 'ห่อหุ้ม'], { at: [56, 100] }), E('dk', 'd', ['encrypts', 'เข้ารหัส'], { at: [268, 30] }), E('edk', 'd', ['stored with', 'เก็บคู่กัน'], { dash: true, at: [268, 100] })] },

    kinesis: { h: 120, cap: ['Many consumers read the same ordered stream in real time. Data is kept (24 hours by default) so it can be read again.', 'ผู้อ่านหลายรายอ่านสตรีมเดียวกันตามลำดับแบบเรียลไทม์ ข้อมูลถูกเก็บไว้ (24 ชั่วโมงโดยค่าเริ่มต้น) จึงอ่านซ้ำได้'],
      groups: [],
      nodes: [N('p', 6, 38, 70, 42, ['Producers\nclicks, IoT', 'ผู้ส่ง\nคลิก, IoT'], 'compute', 'server'),
        N('ks', 94, 30, 102, 58, ['Kinesis Data\nStreams\nshards · replay', 'Kinesis Data\nStreams\nshard · อ่านซ้ำได้'], 'data', 'activity', /kinesis data streams|kinesis|shard|stream/i),
        N('l', 214, 4, 100, 30, 'Lambda', 'compute'), N('f', 214, 44, 100, 30, 'Data Firehose → S3', 'data', '', /firehose/i), N('a', 214, 84, 100, 30, ['Other apps', 'แอปอื่น'], 'compute')],
      edges: [E('p', 'ks'), E('ks', 'l'), E('ks', 'f'), E('ks', 'a')] },

    datalake: { h: 132, cap: ['Keep raw data cheaply in S3, describe it in the Glue Data Catalog, then query it where it is.', 'เก็บข้อมูลดิบใน S3 ราคาถูก อธิบายโครงสร้างไว้ใน Glue Data Catalog แล้วค้นหาจากที่เดิมได้เลย'],
      groups: [],
      nodes: [N('src', 6, 44, 68, 42, ['Sources\nDBs, apps', 'แหล่งข้อมูล\nDB, แอป'], 'user', 'database'), N('s3', 90, 44, 80, 42, ['S3\ndata lake', 'S3\ndata lake'], 'storage', 'inbox', /data lake|lake formation|^(amazon )?s3$/i),
        N('g', 186, 4, 128, 32, ['Glue · ETL + catalog', 'Glue · ETL + catalog'], 'data', '', /\bglue\b|crawler|data catalog|databrew/i), N('at', 186, 48, 128, 32, ['Athena · SQL on S3', 'Athena · SQL บน S3'], 'data', '', /athena/i),
        N('rs', 186, 92, 128, 32, ['Redshift · QuickSight', 'Redshift · QuickSight'], 'data', '', /redshift|quicksight|emr/i)],
      edges: [E('src', 's3'), E('s3', 'g'), E('s3', 'at'), E('s3', 'rs')] },

    rag: { h: 150, cap: ['Retrieval-augmented generation: the model answers from your own, up-to-date documents without being retrained, and can cite them.', 'Retrieval-augmented generation: โมเดลตอบจากเอกสารของคุณที่อัปเดตอยู่เสมอ โดยไม่ต้องเทรนใหม่ และอ้างอิงแหล่งที่มาได้'],
      groups: [],
      nodes: [N('docs', 6, 6, 66, 34, ['Documents', 'เอกสาร'], 'storage', 'inbox'), N('ch', 84, 6, 66, 34, ['Chunks', 'ชิ้นข้อความ'], 'ai', '', /chunk/i),
        N('em', 162, 6, 70, 34, ['Embeddings', 'Embedding'], 'ai', '', /embedding/i), N('vs', 244, 6, 70, 34, ['Vector\nstore', 'Vector\nstore'], 'db', 'database', /vector|opensearch|pgvector/i),
        N('q', 6, 98, 66, 44, ['Question', 'คำถาม'], 'user', 'user'), N('rt', 92, 98, 92, 44, ['Retrieve\nrelevant chunks', 'ดึงชิ้นที่\nเกี่ยวข้อง'], 'ai', '', /retriev|knowledge base|\brag\b/i),
        N('fm', 202, 98, 112, 44, ['Foundation model\nanswers from them', 'Foundation model\nตอบจากชิ้นเหล่านั้น'], 'ai', 'sparkle', /foundation model|bedrock|\bllm\b/i)],
      edges: [E('docs', 'ch'), E('ch', 'em'), E('em', 'vs'), E('q', 'rt'), E('vs', 'rt', ['search', 'ค้นหา']), E('rt', 'fm')] },

    mllife: { h: 116, cap: ['Most of the work is in the data. Monitoring catches drift, and the model is retrained.', 'งานส่วนใหญ่อยู่ที่ข้อมูล การเฝ้าดูช่วยจับ drift แล้วจึงเทรนโมเดลใหม่'],
      groups: [],
      nodes: [N('d', 6, 6, 96, 40, ['Collect + label\n(Ground Truth)', 'เก็บ + ติดป้าย\n(Ground Truth)'], 'ai', '', /ground truth|label/i), N('p', 112, 6, 96, 40, ['Prepare\nfeatures', 'เตรียม\nfeature'], 'ai', '', /feature|data wrangler|preprocess/i),
        N('t', 218, 6, 96, 40, ['Train\nhyperparameters', 'เทรน\nhyperparameter'], 'ai', '', /train|hyperparameter|epoch|fine-tun/i), N('e', 218, 70, 96, 40, ['Evaluate\nmetrics', 'ประเมินผล\nเมตริก'], 'ai', '', /evaluat|accuracy|precision|recall|\bf1\b|rmse|overfit|underfit|confusion/i),
        N('dp', 112, 70, 96, 40, ['Deploy\ninference', 'Deploy\ninference'], 'ai', '', /deploy|inference|endpoint|batch transform/i), N('m', 6, 70, 96, 40, ['Monitor\ndrift', 'เฝ้าดู\ndrift'], 'ai', '', /monitor|drift/i)],
      edges: [E('d', 'p'), E('p', 't'), E('t', 'e'), E('e', 'dp'), E('dp', 'm'), E('m', 'd', '', { dash: true })] },

    aiservices: { h: 156, cap: ['Ready-made AI services: send data through an API and get results, with no model to train.', 'บริการ AI สำเร็จรูป: ส่งข้อมูลผ่าน API แล้วได้ผลลัพธ์ ไม่ต้องเทรนโมเดล'],
      groups: [],
      nodes: [N('a', 6, 4, 151, 32, ['Images, video → Rekognition', 'ภาพ, วิดีโอ → Rekognition'], 'ai', '', /rekognition/i), N('b', 163, 4, 151, 32, ['Scanned docs → Textract', 'เอกสารสแกน → Textract'], 'ai', '', /textract/i),
        N('c', 6, 42, 151, 32, ['Text meaning → Comprehend', 'วิเคราะห์ข้อความ → Comprehend'], 'ai', '', /comprehend/i), N('d', 163, 42, 151, 32, ['Other languages → Translate', 'ภาษาอื่น → Translate'], 'ai', '', /translate/i),
        N('e', 6, 80, 151, 32, ['Speech → text: Transcribe', 'เสียง → ข้อความ: Transcribe'], 'ai', '', /transcribe/i), N('f', 163, 80, 151, 32, ['Text → speech: Polly', 'ข้อความ → เสียง: Polly'], 'ai', '', /polly/i),
        N('g', 6, 118, 151, 32, ['Chatbots → Lex', 'แชตบอต → Lex'], 'ai', '', /\blex\b/i), N('h', 163, 118, 151, 32, ['Search documents → Kendra', 'ค้นหาเอกสาร → Kendra'], 'ai', '', /kendra|personalize/i)],
      edges: [] },

    pricing: { h: 134, cap: ['Steady, always-on load → commit for 1–3 years. Interruptible jobs → Spot. Short or unpredictable → On-Demand.', 'โหลดคงที่ตลอด → ผูกมัด 1–3 ปี งานที่หยุดได้ → Spot งานสั้นหรือคาดเดาไม่ได้ → On-Demand'],
      groups: [],
      nodes: [N('od', 6, 6, 151, 58, ['On-Demand\nno commitment\nfull price', 'On-Demand\nไม่ผูกมัด\nราคาเต็ม'], 'compute', '', /on-demand/i),
        N('sp', 163, 6, 151, 58, ['Savings Plans, RIs\n1 or 3 years\nup to ~72% off', 'Savings Plans, RI\n1 หรือ 3 ปี\nลดได้ถึง ~72%'], 'compute', '', /savings plan|reserved/i),
        N('spot', 6, 70, 151, 58, ['Spot\nspare capacity, up to 90% off\ncan be interrupted', 'Spot\nความจุเหลือ ลดได้ถึง 90%\nถูกเรียกคืนได้'], 'compute', '', /\bspot\b/i),
        N('ded', 163, 70, 151, 58, ['Dedicated Hosts\na server just for you\nlicences, compliance', 'Dedicated Hosts\nเซิร์ฟเวอร์ของคุณเอง\nไลเซนส์, compliance'], 'compute', '', /dedicated/i)],
      edges: [] },

    cicd: { h: 104, cap: ['Every change goes through the same automatic build, test and deploy steps, so releases are repeatable.', 'ทุกการเปลี่ยนแปลงผ่านขั้นตอน build, test และ deploy อัตโนมัติแบบเดียวกัน การปล่อยเวอร์ชันจึงทำซ้ำได้'],
      groups: [G(6, 6, 308, 92, 'CodePipeline', 'solid', /codepipeline|pipeline/i)],
      nodes: [N('s', 16, 34, 84, 44, ['Source\nGit repo', 'Source\nGit repo'], 'plain', 'code'), N('b', 118, 34, 84, 44, ['CodeBuild\nbuild + test', 'CodeBuild\nbuild + test'], 'compute', '', /codebuild|buildspec/i),
        N('d', 220, 30, 84, 52, ['CodeDeploy\nin-place or\nblue/green', 'CodeDeploy\nin-place หรือ\nblue/green'], 'compute', '', /codedeploy|blue\/green|canary|appspec|linear/i)],
      edges: [E('s', 'b'), E('b', 'd')] },

    monitor: { h: 132, cap: ['CloudWatch = how resources perform. CloudTrail = who did what (API calls). Config = how resources are configured over time.', 'CloudWatch = ทรัพยากรทำงานอย่างไร, CloudTrail = ใครทำอะไร (การเรียก API), Config = การตั้งค่าเปลี่ยนไปอย่างไร'],
      groups: [],
      nodes: [N('r', 6, 46, 72, 40, ['Your\nresources', 'ทรัพยากร\nของคุณ'], 'compute', 'server'),
        N('cw', 96, 4, 102, 42, ['CloudWatch\nmetrics + logs', 'CloudWatch\nเมตริก + ล็อก'], 'mgmt', 'activity', /cloudwatch|metric|logs? insights|dashboard/i), N('al', 214, 4, 100, 42, ['Alarm →\nSNS, Auto Scaling', 'Alarm →\nSNS, Auto Scaling'], 'mgmt', 'bell', /alarm/i),
        N('ct', 96, 86, 102, 42, ['CloudTrail\nwho called which API', 'CloudTrail\nใครเรียก API อะไร'], 'mgmt', '', /cloudtrail|api call|audit/i), N('cf', 214, 86, 100, 42, ['Config\nsettings history', 'Config\nประวัติการตั้งค่า'], 'mgmt', '', /\bconfig\b/i)],
      edges: [E('r', 'cw'), E('cw', 'al'), E('r', 'ct'), E('ct', 'cf', '', { none: true })] },

    orgs: { h: 140, cap: ['SCPs set the most that any account below them may do. Billing for every account is combined at the top.', 'SCP กำหนดขอบเขตสูงสุดที่บัญชีด้านล่างทำได้ และค่าใช้จ่ายของทุกบัญชีรวมกันที่ด้านบน'],
      groups: [],
      nodes: [N('root', 70, 4, 112, 34, ['Organization\nmanagement account', 'Organization\nบัญชีจัดการ'], 'mgmt', '', /organizations|consolidated billing|management account|control tower/i),
        N('scp', 196, 4, 118, 34, ['SCP guardrail\ne.g. deny Regions', 'SCP guardrail\nเช่น ห้ามบาง Region'], 'sec', 'shield', /\bscps?\b|service control/i),
        N('o1', 24, 56, 110, 28, 'OU: Production', 'mgmt'), N('o2', 186, 56, 110, 28, 'OU: Sandbox', 'mgmt'),
        N('a1', 6, 106, 70, 28, ['Account', 'บัญชี'], 'plain'), N('a2', 84, 106, 70, 28, ['Account', 'บัญชี'], 'plain'), N('a3', 166, 106, 70, 28, ['Account', 'บัญชี'], 'plain'), N('a4', 244, 106, 70, 28, ['Account', 'บัญชี'], 'plain')],
      edges: [E('root', 'o1'), E('root', 'o2'), E('scp', 'o2', '', { dash: true }), E('o1', 'a1'), E('o1', 'a2'), E('o2', 'a3'), E('o2', 'a4')] },

    // ---- AI Practitioner ----
    mltypes: { h: 122, cap: ['Supervised learning learns from labeled examples to predict a category (classification) or a number (regression). Unsupervised finds groups in unlabeled data. Reinforcement learns from rewards.', 'Supervised เรียนจากตัวอย่างที่มีป้ายกำกับ เพื่อทายหมวดหมู่ (classification) หรือตัวเลข (regression) ส่วน Unsupervised หากลุ่มในข้อมูลที่ไม่มีป้าย และ Reinforcement เรียนจากรางวัล'],
      groups: [],
      nodes: [N('sup', 6, 4, 148, 40, ['Supervised\nlabeled data', 'Supervised\nข้อมูลมีป้ายกำกับ'], 'ai', '', /(^|[^n])supervised/i),
        N('uns', 160, 4, 76, 40, ['Unsupervised\nno labels', 'Unsupervised\nไม่มีป้าย'], 'ai', '', /unsupervised/i),
        N('rl', 240, 4, 74, 40, ['Reinforcement\nrewards', 'Reinforcement\nรางวัล'], 'ai', '', /reinforcement/i),
        N('cls', 6, 72, 72, 44, ['Classification\na category\ne.g. spam', 'Classification\nหมวดหมู่\nเช่น สแปม'], 'data', '', /classification/i),
        N('reg', 82, 72, 72, 44, ['Regression\na number\ne.g. a price', 'Regression\nตัวเลข\nเช่น ราคา'], 'data', '', /regression|rmse/i),
        N('clu', 160, 72, 76, 44, ['Clustering\ngroups', 'Clustering\nจัดกลุ่ม'], 'data', '', /cluster|group/i),
        N('ag', 240, 72, 74, 44, ['Agent tries\nactions', 'Agent ลอง\nทำแล้วเรียนรู้'], 'data', '', /reinforcement|reward/i)],
      edges: [E('sup', 'cls'), E('sup', 'reg'), E('uns', 'clu'), E('rl', 'ag')] },

    confusion: { h: 150, cap: ['Precision: of everything flagged positive, how much was right (few false alarms). Recall: of all the real positives, how many were caught (few misses, as in fraud detection).', 'Precision: ในสิ่งที่ทายว่าใช่ ถูกกี่ส่วน (แจ้งเตือนผิดน้อย) Recall: ในของที่ใช่จริงทั้งหมด จับได้กี่ส่วน (พลาดน้อย เช่น ตรวจจับการโกง)'],
      groups: [],
      nodes: [N('p1', 60, 4, 70, 20, ['Predicted yes', 'ทายว่าใช่'], 'plain'), N('p2', 134, 4, 70, 20, ['Predicted no', 'ทายว่าไม่ใช่'], 'plain'),
        N('a1', 4, 28, 52, 40, ['Actually\nyes', 'จริงๆ\nใช่'], 'plain'), N('a2', 4, 72, 52, 40, ['Actually\nno', 'จริงๆ\nไม่ใช่'], 'plain'),
        N('tp', 60, 28, 70, 40, ['True\npositive', 'True\npositive'], 'ai', '', /true positive/i), N('fn', 134, 28, 70, 40, ['False\nnegative', 'False\nnegative'], 'sec', '', /false negative|recall/i),
        N('fp', 60, 72, 70, 40, ['False\npositive', 'False\npositive'], 'sec', '', /false positive|precision/i), N('tn', 134, 72, 70, 40, ['True\nnegative', 'True\nnegative'], 'ai', '', /true negative/i),
        N('pr', 210, 28, 104, 40, ['Precision\nTP ÷ (TP + FP)', 'Precision\nTP ÷ (TP + FP)'], 'mgmt', '', /precision/i),
        N('rc', 210, 72, 104, 40, ['Recall\nTP ÷ (TP + FN)', 'Recall\nTP ÷ (TP + FN)'], 'mgmt', '', /recall/i),
        N('f1', 60, 118, 254, 26, ['F1 = balance of both · Accuracy = right ÷ all', 'F1 = สมดุลของทั้งสอง · Accuracy = ถูก ÷ ทั้งหมด'], 'mgmt', '', /\bf1\b|accuracy/i)],
      edges: [] },

    datasplit: { h: 92, cap: ['The model learns from the training set, settings are tuned on the validation set, and the untouched test set gives the final, honest score.', 'โมเดลเรียนจากชุด training ปรับค่าด้วยชุด validation และใช้ชุด test ที่ไม่เคยเห็นมาก่อนวัดผลครั้งสุดท้ายอย่างตรงไปตรงมา'],
      groups: [],
      nodes: [N('tr', 6, 6, 174, 40, ['Training · about 70%\nthe model learns', 'Training · ราว 70%\nโมเดลเรียนรู้'], 'ai', '', /training (set|data)/i),
        N('va', 184, 6, 64, 40, ['Validation\ntune', 'Validation\nปรับค่า'], 'ai', '', /validation/i),
        N('te', 252, 6, 62, 40, ['Test\nfinal check', 'Test\nวัดผลจริง'], 'ai', '', /test set|final check|new data/i),
        N('of', 6, 56, 308, 30, ['Overfitting = great on training data, poor on new data', 'Overfitting = เก่งกับข้อมูลที่เทรน แต่แย่กับข้อมูลใหม่'], 'plain', '', /overfit/i)],
      edges: [] },

    llm: { h: 146, cap: ['Text is split into tokens, and the model can only see so many at once (its context window). Temperature and top-p control how random the answer is; max tokens and stop sequences control its length.', 'ข้อความถูกแบ่งเป็น token และโมเดลเห็นได้จำกัดในครั้งเดียว (context window) Temperature และ top-p กำหนดความสุ่มของคำตอบ ส่วน max tokens และ stop sequence กำหนดความยาว'],
      groups: [G(6, 60, 308, 80, ['Inference settings', 'การตั้งค่าตอนเรียกใช้'], 'dash')],
      nodes: [N('p', 6, 6, 80, 40, ['Prompt\nyour input', 'Prompt\nข้อความที่ส่ง'], 'user', 'user', /\bprompt\b/i),
        N('t', 104, 6, 80, 40, ['Tokens\nword pieces', 'Token\nชิ้นของคำ'], 'ai', '', /token/i),
        N('m', 202, 6, 112, 40, ['Foundation model\ncontext window', 'Foundation model\ncontext window'], 'ai', '', /context window|forget/i),
        N('tmp', 14, 80, 98, 52, ['Temperature\nlow = focused\nhigh = creative', 'Temperature\nต่ำ = แม่นยำ\nสูง = สร้างสรรค์'], 'mgmt', '', /temperature|creative|random|deterministic|focused/i),
        N('tp', 118, 80, 90, 52, ['Top-p\nshare of likely\nwords it uses', 'Top-p\nเลือกจากคำที่\nน่าจะเป็นกี่ส่วน'], 'mgmt', '', /top-p|nucleus/i),
        N('mx', 214, 80, 92, 52, ['Max tokens\nstop sequences\n= length', 'Max tokens\nstop sequence\n= ความยาว'], 'mgmt', '', /max(imum)? (tokens|length)|stop sequence/i)],
      edges: [E('p', 't'), E('t', 'm')] },

    fmcustom: { h: 112, cap: ['Try the cheapest option first. Prompting only changes the input; RAG adds your documents when answering; fine-tuning and continued pre-training change the model itself and need more data and cost.', 'ลองวิธีที่ถูกที่สุดก่อน Prompt เปลี่ยนแค่ข้อความที่ส่ง RAG เพิ่มเอกสารของคุณตอนตอบ ส่วน fine-tuning และ continued pre-training เปลี่ยนตัวโมเดลเอง ต้องใช้ข้อมูลและค่าใช้จ่ายมากกว่า'],
      groups: [],
      nodes: [N('pe', 6, 8, 72, 52, ['Prompt\nengineering\nfew-shot, CoT', 'Prompt\nengineering\nfew-shot, CoT'], 'ai', '', /prompt engineering|zero-shot|few-shot|chain-of-thought|system prompt|prompt template|json/i),
        N('rag', 85, 8, 72, 52, ['RAG\nadd your\ndocuments', 'RAG\nเพิ่มเอกสาร\nของคุณ'], 'ai', '', /\brag\b|retriev/i),
        N('ft', 164, 8, 72, 52, ['Fine-tuning\nlabeled\nexamples', 'Fine-tuning\nตัวอย่าง\nมีป้ายกำกับ'], 'ai', '', /fine-tun|distillation/i),
        N('cp', 243, 8, 71, 52, ['Continued\npre-training\ndomain data', 'Continued\npre-training\nข้อมูลเฉพาะ'], 'ai', '', /pre-train/i)],
      lines: [{ x1: 10, y1: 80, x2: 310, y2: 80, t: ['cheap and quick  →  more data, cost and effort', 'ถูกและเร็ว  →  ใช้ข้อมูล เงิน และแรงมากขึ้น'] }],
      edges: [] },

    agents: { h: 124, cap: ['An agent breaks a request into steps, calls your APIs through action groups, looks things up in a knowledge base, and then answers.', 'Agent แบ่งคำขอเป็นขั้นตอน เรียก API ของคุณผ่าน action group ค้นข้อมูลจาก knowledge base แล้วจึงตอบ'],
      groups: [],
      nodes: [N('u', 6, 42, 64, 40, ['User\nrequest', 'คำขอ\nผู้ใช้'], 'user', ''),
        N('ag', 86, 36, 104, 52, ['Bedrock Agent\nplans the steps\nwith a model', 'Bedrock Agent\nวางแผนขั้นตอน\nด้วยโมเดล'], 'ai', '', /agent/i),
        N('act', 208, 6, 106, 44, ['Action groups\nyour APIs, Lambda', 'Action group\nAPI ของคุณ, Lambda'], 'compute', '', /action group|api|function/i),
        N('kb', 208, 74, 106, 44, ['Knowledge base\nyour documents', 'Knowledge base\nเอกสารของคุณ'], 'db', '', /knowledge base/i)],
      edges: [E('u', 'ag'), E('ag', 'act'), E('ag', 'kb')] },

    guardrails: { h: 112, cap: ['Guardrails check both the prompt going in and the answer coming out, and the same guardrail works with any Bedrock model.', 'Guardrails ตรวจทั้ง prompt ที่ส่งเข้าและคำตอบที่ออกมา และใช้ guardrail เดียวกันกับโมเดลใดก็ได้ใน Bedrock'],
      groups: [],
      nodes: [N('u', 6, 8, 70, 44, ['Prompt\nfrom user', 'Prompt\nจากผู้ใช้'], 'user', ''),
        N('g', 94, 4, 128, 52, ['Bedrock Guardrails\ndenied topics, filters,\nPII redaction', 'Bedrock Guardrails\nหัวข้อต้องห้าม, ตัวกรอง,\nปิดบัง PII'], 'sec', '', /guardrail|denied topic|filter|redact|harmful/i),
        N('m', 240, 8, 74, 44, ['Foundation\nmodel', 'Foundation\nmodel'], 'ai', ''),
        N('pa', 6, 72, 308, 34, ['Also blocks prompt attacks:\nprompt injection and jailbreaks', 'บล็อกการโจมตีด้วย prompt ด้วย:\nprompt injection และ jailbreak'], 'sec', '', /prompt injection|jailbreak|prompt attack/i)],
      edges: [E('u', 'g'), E('g', 'm')] },

    respai: { h: 146, cap: ['The dimensions of responsible AI. For high-stakes or low-confidence results, Amazon A2I sends them to people to review.', 'มิติของ AI ที่มีความรับผิดชอบ สำหรับผลลัพธ์ที่สำคัญหรือความมั่นใจต่ำ Amazon A2I ส่งให้คนตรวจทาน'],
      groups: [],
      nodes: [N('fa', 6, 4, 151, 24, ['Fairness · no bias', 'Fairness · ไม่ลำเอียง'], 'ai', '', /fairness|bias/i),
        N('ex', 163, 4, 151, 24, ['Explainability · why it decided', 'Explainability · อธิบายได้'], 'ai', '', /explainab/i),
        N('pv', 6, 32, 151, 24, ['Privacy & security', 'Privacy & security'], 'ai', '', /privacy/i),
        N('sa', 163, 32, 151, 24, ['Safety · avoid harm', 'Safety · ไม่ก่ออันตราย'], 'ai', '', /safety/i),
        N('co', 6, 60, 151, 24, ['Controllability · steer it', 'Controllability · ควบคุมได้'], 'ai', '', /controllab/i),
        N('ro', 163, 60, 151, 24, ['Robustness · reliable', 'Robustness · ทำงานเสถียร'], 'ai', '', /robust|veracity/i),
        N('go', 6, 88, 151, 24, ['Governance · policies', 'Governance · มีนโยบาย'], 'ai', '', /governance/i),
        N('tr', 163, 88, 151, 24, ['Transparency · say it is AI', 'Transparency · บอกว่าเป็น AI'], 'ai', '', /transparen/i),
        N('a2i', 6, 116, 308, 26, ['Human review of uncertain results: Amazon A2I', 'ให้คนตรวจผลที่ไม่แน่ใจ: Amazon A2I'], 'user', '', /augmented ai|\ba2i\b|human review/i)],
      edges: [] },

    fminfer: { h: 104, cap: ['Ways to run a Bedrock model: pay per token on demand, run large jobs in batch for less, or reserve guaranteed capacity with Provisioned Throughput.', 'วิธีเรียกใช้โมเดลใน Bedrock: จ่ายตาม token แบบ on-demand, รันงานจำนวนมากแบบ batch ในราคาที่ถูกกว่า หรือจองความจุที่รับประกันด้วย Provisioned Throughput'],
      groups: [],
      nodes: [N('od', 6, 6, 98, 52, ['On-demand\npay per token', 'On-demand\nจ่ายตาม token'], 'ai', '', /on-demand|per token/i),
        N('bt', 111, 6, 98, 52, ['Batch\nmany prompts,\nlower price', 'Batch\nprompt จำนวนมาก\nราคาถูกกว่า'], 'ai', '', /batch/i),
        N('pt', 216, 6, 98, 52, ['Provisioned\nThroughput\ncommitted term', 'Provisioned\nThroughput\nผูกสัญญา'], 'ai', '', /provisioned throughput/i),
        N('st', 6, 68, 308, 28, ['Streaming: show tokens as they are generated', 'Streaming: แสดง token ทันทีที่สร้าง'], 'plain', '', /stream/i)],
      edges: [] },

    evals: { h: 96, cap: ['Automatic metrics compare output with reference answers; people or another model judge quality that metrics miss. Bedrock model evaluation runs these to compare models.', 'เมตริกอัตโนมัติเทียบผลลัพธ์กับคำตอบอ้างอิง ส่วนคนหรือโมเดลอื่นช่วยตัดสินคุณภาพที่เมตริกจับไม่ได้ Bedrock model evaluation ใช้วิธีเหล่านี้เปรียบเทียบโมเดล'],
      groups: [],
      nodes: [N('ro', 6, 4, 151, 26, ['ROUGE · summaries', 'ROUGE · สรุปความ'], 'mgmt', '', /rouge/i),
        N('bl', 163, 4, 151, 26, ['BLEU · translations', 'BLEU · การแปล'], 'mgmt', '', /bleu/i),
        N('bs', 6, 34, 151, 26, ['BERTScore · same meaning', 'BERTScore · ความหมายตรง'], 'mgmt', '', /bertscore/i),
        N('hu', 163, 34, 151, 26, ['People · most realistic', 'คนตรวจ · สมจริงที่สุด'], 'user', '', /people|human/i),
        N('lj', 6, 64, 151, 26, ['LLM-as-a-judge', 'LLM-as-a-judge'], 'ai', '', /llm-as-a-judge|model to score/i),
        N('be', 163, 64, 151, 26, ['Bedrock model evaluation', 'Bedrock model evaluation'], 'ai', '', /model evaluation/i)],
      edges: [] },

    aistack: { h: 160, cap: ['Each box sits inside the one around it. Foundation models are large generative models pre-trained on broad data, so one model can be adapted to many tasks.', 'แต่ละกล่องอยู่ในกล่องที่ใหญ่กว่า Foundation model คือโมเดล generative ขนาดใหญ่ที่เทรนล่วงหน้าด้วยข้อมูลกว้างๆ จึงนำไปปรับใช้ได้หลายงาน'],
      groups: [G(4, 4, 312, 152, ['Artificial intelligence', 'ปัญญาประดิษฐ์ (AI)'], 'solid'),
        G(14, 24, 292, 126, ['Machine learning · learns from data', 'Machine learning · เรียนรู้จากข้อมูล'], 'dash', /machine learning/i),
        G(24, 44, 272, 100, ['Deep learning · many-layer neural networks', 'Deep learning · neural network หลายชั้น'], 'dash', /deep learning|neural/i),
        G(34, 64, 252, 74, ['Generative AI · creates new content', 'Generative AI · สร้างเนื้อหาใหม่'], 'solid', /generative|foundation model|creates new/i)],
      nodes: [N('llm', 42, 84, 78, 46, ['LLMs · text\ntransformers', 'LLM · ข้อความ\ntransformer'], 'ai', '', /language model|\bllm|transformer|self-attention|\btext\b/i),
        N('dif', 126, 84, 74, 46, ['Diffusion\nimages', 'Diffusion\nรูปภาพ'], 'ai', '', /diffusion|image/i),
        N('mm', 206, 84, 72, 46, ['Multimodal\ntext + images', 'Multimodal\nข้อความ+ภาพ'], 'ai', '', /multimodal|more than one type/i)],
      edges: [] },

    // ---- Cloud Practitioner ----
    wellarch: { h: 112, cap: ['The six pillars of the AWS Well-Architected Framework. Questions often describe a pillar’s goal and ask you to name it.', 'หกเสาหลักของ AWS Well-Architected Framework ข้อสอบมักบรรยายเป้าหมายของเสาหนึ่งแล้วให้ตอบชื่อ'],
      groups: [],
      nodes: [N('op', 6, 4, 100, 50, ['Operational\nexcellence\nrun + improve', 'Operational\nexcellence\nรันและปรับปรุง'], 'mgmt', '', /operational excellence/i),
        N('se', 110, 4, 100, 50, ['Security\nprotect data\nand systems', 'Security\nปกป้องข้อมูล\nและระบบ'], 'sec', '', /^security$/i),
        N('re', 214, 4, 100, 50, ['Reliability\nrecover, meet\ndemand', 'Reliability\nกู้คืนได้\nรับโหลดได้'], 'compute', '', /reliability/i),
        N('pe', 6, 58, 100, 50, ['Performance\nefficiency\nright resources', 'Performance\nefficiency\nใช้ทรัพยากรเหมาะ'], 'net', '', /performance efficiency/i),
        N('co', 110, 58, 100, 50, ['Cost\noptimization\nno waste', 'Cost\noptimization\nไม่จ่ายเกิน'], 'storage', '', /cost optimization/i),
        N('su', 214, 58, 100, 50, ['Sustainability\nless energy\nand impact', 'Sustainability\nลดพลังงาน\nและผลกระทบ'], 'ai', '', /sustainability/i)],
      edges: [] },

    sevenrs: { h: 178, cap: ['The 7 Rs of migration, from the least change to the most. Rehost moves an app as it is; refactor rebuilds it for the cloud.', '7R ของการย้ายระบบ จากเปลี่ยนน้อยที่สุดไปมากที่สุด Rehost ย้ายแอปไปทั้งอย่างนั้น ส่วน Refactor สร้างใหม่ให้เหมาะกับคลาวด์'],
      groups: [],
      nodes: [N('r1', 6, 4, 308, 22, ['Retire · switch it off', 'Retire · ปิดทิ้ง'], 'plain', '', /retire/i),
        N('r2', 6, 29, 308, 22, ['Retain · keep it where it is for now', 'Retain · เก็บไว้ที่เดิมก่อน'], 'plain', '', /retain/i),
        N('r3', 6, 54, 308, 22, ['Rehost · lift and shift, no changes', 'Rehost · ยกไปทั้งอย่างนั้น ไม่แก้'], 'mgmt', '', /rehost|lift.and.shift/i),
        N('r4', 6, 79, 308, 22, ['Relocate · move VMware to AWS', 'Relocate · ย้าย VMware ไป AWS'], 'mgmt', '', /relocate/i),
        N('r5', 6, 104, 308, 22, ['Repurchase · switch to a SaaS product', 'Repurchase · เปลี่ยนไปใช้ SaaS'], 'mgmt', '', /repurchase/i),
        N('r6', 6, 129, 308, 22, ['Replatform · small tweaks, e.g. a managed DB', 'Replatform · ปรับเล็กน้อย เช่น ใช้ DB แบบ managed'], 'compute', '', /replatform/i),
        N('r7', 6, 154, 308, 22, ['Refactor · re-architect for the cloud', 'Refactor · ออกแบบใหม่ให้เหมาะกับคลาวด์'], 'compute', '', /refactor|re-architect/i)],
      edges: [] },

    svcmodels: { h: 176, cap: ['The more the provider manages, the less control you have. IaaS gives you the operating system; SaaS gives you a finished app.', 'ยิ่งผู้ให้บริการดูแลมาก คุณยิ่งควบคุมได้น้อย IaaS ให้คุณจัดการระบบปฏิบัติการ ส่วน SaaS ให้แอปที่พร้อมใช้'],
      groups: [G(6, 118, 308, 54, ['Deployment models', 'รูปแบบการติดตั้ง'], 'dash', /deployment model/i)],
      nodes: [N('h1', 6, 4, 100, 22, ['IaaS · e.g. EC2', 'IaaS · เช่น EC2'], 'compute', '', /infrastructure as a service|iaas|most control/i),
        N('h2', 110, 4, 100, 22, ['PaaS · Beanstalk', 'PaaS · Beanstalk'], 'compute', '', /platform as a service|paas/i),
        N('h3', 214, 4, 100, 22, ['SaaS · e.g. CRM', 'SaaS · เช่น CRM'], 'compute', '', /software as a service|saas/i),
        N('a1', 6, 30, 100, 24, ['App · you', 'แอป · คุณ'], 'user'), N('a2', 110, 30, 100, 24, ['App · you', 'แอป · คุณ'], 'user'), N('a3', 214, 30, 100, 24, ['App · provider', 'แอป · ผู้ให้บริการ'], 'compute'),
        N('o1', 6, 58, 100, 24, ['OS · you', 'OS · คุณ'], 'user'), N('o2', 110, 58, 100, 24, ['OS · provider', 'OS · ผู้ให้บริการ'], 'compute'), N('o3', 214, 58, 100, 24, ['OS · provider', 'OS · ผู้ให้บริการ'], 'compute'),
        N('s1', 6, 86, 100, 24, ['Servers · provider', 'เซิร์ฟเวอร์ · ผู้ให้บริการ'], 'compute'), N('s2', 110, 86, 100, 24, ['Servers · provider', 'เซิร์ฟเวอร์ · ผู้ให้บริการ'], 'compute'), N('s3', 214, 86, 100, 24, ['Servers · provider', 'เซิร์ฟเวอร์ · ผู้ให้บริการ'], 'compute'),
        N('d1', 14, 136, 96, 30, ['Cloud · all in AWS', 'Cloud · อยู่บน AWS'], 'net', '', /^cloud|cloud-native|all in (the )?cloud/i),
        N('d2', 114, 136, 92, 30, ['Hybrid · both', 'Hybrid · ผสมกัน'], 'net', '', /hybrid/i),
        N('d3', 210, 136, 96, 30, ['On-premises only', 'On-premises เท่านั้น'], 'net', '', /on-premises|private cloud/i)],
      edges: [] },

    scaling: { h: 112, cap: ['Scaling up makes one machine bigger, which has a limit and a single point of failure. Scaling out adds more machines, which is what elasticity and fault tolerance rely on.', 'Scale up คือทำให้เครื่องเดียวใหญ่ขึ้น ซึ่งมีขีดจำกัดและพังจุดเดียวทั้งระบบ Scale out คือเพิ่มจำนวนเครื่อง ซึ่งเป็นพื้นฐานของ elasticity และ fault tolerance'],
      groups: [G(6, 4, 150, 104, ['Scale up · vertical', 'Scale up · แนวตั้ง'], 'dash', /\bup\b|vertical/i), G(164, 4, 150, 104, ['Scale out · horizontal', 'Scale out · แนวนอน'], 'dash', /\bout\b|horizontal|elastic|fault/i)],
      nodes: [N('u1', 16, 50, 44, 28, 'EC2', 'compute'), N('u2', 84, 30, 62, 68, ['Bigger\nEC2\nmore RAM', 'EC2\nใหญ่ขึ้น\nRAM มากขึ้น'], 'compute'),
        N('o1', 174, 50, 44, 28, 'EC2', 'compute'), N('o2', 250, 26, 54, 22, 'EC2', 'compute'), N('o3', 250, 53, 54, 22, 'EC2', 'compute'), N('o4', 250, 80, 54, 22, 'EC2', 'compute')],
      edges: [E('u1', 'u2'), E('o1', 'o3')] },

    support: { h: 138, cap: ['Each plan adds to the one above it. Business Support+ is the cheapest with every Trusted Advisor check; Enterprise Support adds a designated Technical Account Manager.', 'แต่ละแผนเพิ่มจากแผนด้านบน Business Support+ ถูกที่สุดที่ได้ Trusted Advisor ครบทุกข้อ ส่วน Enterprise Support มี Technical Account Manager ประจำ'],
      groups: [],
      nodes: [N('b', 6, 4, 308, 24, ['Basic · free: customer service, docs, core checks', 'Basic · ฟรี: ฝ่ายบริการลูกค้า, เอกสาร, การตรวจหลัก'], 'plain', '', /^(aws )?basic/i),
        N('bu', 6, 31, 308, 24, ['Business Support+ · 24/7 help, all Trusted Advisor checks', 'Business Support+ · ช่วย 24/7, Trusted Advisor ครบ'], 'net', '', /^business/i),
        N('e', 6, 58, 308, 24, ['Enterprise Support · your own TAM', 'Enterprise Support · มี TAM ประจำ'], 'mgmt', '', /^(aws )?enterprise( support)?( plan)?$/i),
        N('u', 6, 85, 308, 24, ['Unified Operations · TAM and 24/7 incident response', 'Unified Operations · TAM และทีมรับมือเหตุขัดข้อง 24/7'], 'mgmt', '', /unified operations/i),
        N('old', 6, 112, 308, 24, ['Older names: Developer, Business → now Business Support+', 'ชื่อเดิม: Developer, Business → ตอนนี้คือ Business Support+'], 'user', '', /^developer|on-ramp/i)],
      edges: [] },

    costtools: { h: 148, cap: ['Estimate before you build, track while you run, get alerts when costs jump, and act on the recommendations.', 'ประเมินก่อนสร้าง ติดตามระหว่างใช้งาน รับการแจ้งเตือนเมื่อค่าใช้จ่ายพุ่ง แล้วปรับตามคำแนะนำ'],
      groups: [],
      nodes: [N('s1', 6, 4, 70, 24, ['Estimate', 'ประเมิน'], 'storage'), N('t1', 84, 4, 230, 24, ['Pricing Calculator', 'Pricing Calculator'], 'storage', '', /pricing calculator/i),
        N('s2', 6, 33, 70, 24, ['Track', 'ติดตาม'], 'storage'), N('t2', 84, 33, 230, 24, ['Cost Explorer · Cost and Usage Report', 'Cost Explorer · Cost and Usage Report'], 'storage', '', /cost explorer|cost and usage report/i),
        N('s3', 6, 62, 70, 24, ['Organize', 'จัดกลุ่ม'], 'storage'), N('t3', 84, 62, 230, 24, ['Cost allocation tags', 'Cost allocation tags'], 'storage', '', /tags?/i),
        N('s4', 6, 91, 70, 24, ['Alert', 'แจ้งเตือน'], 'storage'), N('t4', 84, 91, 230, 24, ['Budgets · Cost Anomaly Detection', 'Budgets · Cost Anomaly Detection'], 'storage', '', /budgets|anomaly/i),
        N('s5', 6, 120, 70, 24, ['Improve', 'ปรับปรุง'], 'storage'), N('t5', 84, 120, 230, 24, ['Trusted Advisor · Compute Optimizer', 'Trusted Advisor · Compute Optimizer'], 'storage', '', /trusted advisor|compute optimizer/i)],
      edges: [] },

    secmap: { h: 172, cap: ['Match the problem to the service: each security service has one main job.', 'จับคู่ปัญหากับบริการ: บริการความปลอดภัยแต่ละตัวมีหน้าที่หลักอย่างเดียว'],
      groups: [],
      nodes: [N('waf', 6, 4, 151, 24, ['WAF · SQL injection, XSS', 'WAF · SQL injection, XSS'], 'net', '', /\bwaf\b/i),
        N('sh', 163, 4, 151, 24, ['Shield · DDoS attacks', 'Shield · การโจมตี DDoS'], 'net', '', /shield/i),
        N('gd', 6, 32, 151, 24, ['GuardDuty · threats in logs', 'GuardDuty · ภัยคุกคามใน log'], 'mgmt', '', /guardduty/i),
        N('in', 163, 32, 151, 24, ['Inspector · vulnerabilities', 'Inspector · ช่องโหว่'], 'mgmt', '', /inspector/i),
        N('ma', 6, 60, 151, 24, ['Macie · sensitive data in S3', 'Macie · ข้อมูลอ่อนไหวใน S3'], 'mgmt', '', /macie/i),
        N('de', 163, 60, 151, 24, ['Detective · find root cause', 'Detective · หาต้นเหตุ'], 'mgmt', '', /detective/i),
        N('hub', 6, 88, 151, 24, ['Security Hub · one view', 'Security Hub · ดูรวมที่เดียว'], 'mgmt', '', /security hub/i),
        N('art', 163, 88, 151, 24, ['Artifact · compliance reports', 'Artifact · รายงาน compliance'], 'mgmt', '', /artifact/i),
        N('sm', 6, 116, 151, 24, ['Secrets Manager · rotation', 'Secrets Manager · หมุนรหัส'], 'sec', '', /secrets manager/i),
        N('acm', 163, 116, 151, 24, ['ACM · TLS certificates', 'ACM · ใบรับรอง TLS'], 'sec', '', /certificate manager|\bacm\b/i),
        N('ic', 6, 144, 151, 24, ['IAM Identity Center · SSO', 'IAM Identity Center · SSO'], 'user', '', /identity center|single sign-on/i),
        N('cg', 163, 144, 151, 24, ['Cognito · app sign-in', 'Cognito · ล็อกอินในแอป'], 'user', '', /cognito/i)],
      edges: [] },

    dbpick: { h: 182, cap: ['Pick the database by the shape of your data. Relational is for SQL tables and joins; the purpose-built ones fit one kind of data very well.', 'เลือกฐานข้อมูลตามรูปแบบข้อมูล Relational สำหรับตาราง SQL และการ join ส่วนแบบเฉพาะทางเหมาะกับข้อมูลแต่ละชนิด'],
      groups: [],
      nodes: [N('k1', 6, 4, 128, 22, ['Relational · SQL tables', 'Relational · ตาราง SQL'], 'plain'), N('v1', 152, 4, 162, 22, ['RDS · Aurora', 'RDS · Aurora'], 'db', '', /\brds\b|aurora/i),
        N('k2', 6, 30, 128, 22, ['Key-value · any scale', 'Key-value · ขยายได้ไม่จำกัด'], 'plain'), N('v2', 152, 30, 162, 22, ['DynamoDB', 'DynamoDB'], 'db', '', /dynamodb/i),
        N('k3', 6, 56, 128, 22, ['Document · JSON', 'Document · JSON'], 'plain'), N('v3', 152, 56, 162, 22, ['DocumentDB · MongoDB API', 'DocumentDB · MongoDB API'], 'db', '', /documentdb/i),
        N('k4', 6, 82, 128, 22, ['Graph · relationships', 'Graph · ความสัมพันธ์'], 'plain'), N('v4', 152, 82, 162, 22, ['Neptune', 'Neptune'], 'db', '', /neptune/i),
        N('k5', 6, 108, 128, 22, ['Time series · IoT', 'Time series · IoT'], 'plain'), N('v5', 152, 108, 162, 22, ['Timestream', 'Timestream'], 'db', '', /timestream/i),
        N('k6', 6, 134, 128, 22, ['Wide column', 'Wide column'], 'plain'), N('v6', 152, 134, 162, 22, ['Keyspaces · Cassandra', 'Keyspaces · Cassandra'], 'db', '', /keyspaces/i),
        N('k7', 6, 160, 128, 22, ['Analytics warehouse', 'คลังข้อมูลวิเคราะห์'], 'plain'), N('v7', 152, 160, 162, 22, ['Redshift', 'Redshift'], 'db', '', /redshift/i)],
      edges: [E('k1', 'v1'), E('k2', 'v2'), E('k3', 'v3'), E('k4', 'v4'), E('k5', 'v5'), E('k6', 'v6'), E('k7', 'v7')] },

    containers: { h: 116, cap: ['Store images in ECR and run them with ECS (AWS’s own) or EKS (Kubernetes), on EC2 servers you manage or on serverless Fargate.', 'เก็บ image ไว้ใน ECR แล้วรันด้วย ECS (ของ AWS) หรือ EKS (Kubernetes) บน EC2 ที่คุณดูแลเอง หรือบน Fargate แบบ serverless'],
      groups: [G(204, 2, 114, 112, ['Runs on (either)', 'รันบน (เลือกได้)'], 'dash')],
      nodes: [N('r', 6, 38, 70, 44, ['ECR\nimages', 'ECR\nimage'], 'compute', '', /\becr\b|container images?|registry/i),
        N('ecs', 96, 12, 92, 40, ['ECS\nAWS-native', 'ECS\nของ AWS'], 'compute', '', /\becs\b/i),
        N('eks', 96, 68, 92, 40, ['EKS\nKubernetes', 'EKS\nKubernetes'], 'compute', '', /\beks\b|kubernetes/i),
        N('ec2', 212, 22, 98, 36, ['EC2\nyou run servers', 'EC2\nดูแลเครื่องเอง'], 'compute', '', /\bec2\b/i),
        N('fg', 212, 70, 98, 36, ['Fargate\nserverless', 'Fargate\nserverless'], 'compute', '', /fargate/i)],
      edges: [E('r', 'ecs'), E('r', 'eks'), E('ecs', 'ec2'), E('eks', 'fg')] },

    // ---- AI Practitioner · security and governance ----
    aisec: { h: 140, cap: ['A secure AI app: least-privilege IAM, a private connection, guardrails and encryption, and logs for auditing. Turn on invocation logging if you need prompt text.', 'แอป AI ที่ปลอดภัย: IAM แบบ least privilege, การเชื่อมต่อแบบส่วนตัว, guardrails และการเข้ารหัส และ log สำหรับตรวจสอบ เปิด invocation logging ถ้าต้องเก็บข้อความ prompt'],
      groups: [G(4, 88, 312, 48, ['Audit and monitor', 'ตรวจสอบและเฝ้าดู'], 'dash')],
      nodes: [N('app', 6, 14, 74, 56, ['Your app\nIAM role,\nleast privilege', 'แอปของคุณ\nIAM role\nสิทธิ์น้อยที่สุด'], 'compute', '', /\biam\b|least.privilege|permissions?|arn/i),
        N('pl', 94, 20, 76, 44, ['PrivateLink\nno internet', 'PrivateLink\nไม่ผ่านเน็ต'], 'net', '', /privatelink|vpc|endpoint|network isolation/i),
        N('br', 186, 6, 128, 72, ['Amazon Bedrock\nGuardrails\nKMS encryption\nTLS in transit', 'Amazon Bedrock\nGuardrails\nเข้ารหัสด้วย KMS\nTLS ระหว่างส่ง'], 'ai', '', /guardrail|kms|encrypt|tls/i),
        N('ct', 12, 104, 96, 26, ['CloudTrail', 'CloudTrail'], 'mgmt', '', /cloudtrail/i),
        N('il', 112, 104, 96, 26, ['Invocation logs', 'Invocation logs'], 'mgmt', '', /invocation log/i),
        N('cw', 212, 104, 96, 26, ['CloudWatch', 'CloudWatch'], 'mgmt', '', /cloudwatch|metrics?/i)],
      edges: [E('app', 'pl'), E('pl', 'br')] },

    scoping: { h: 140, cap: ['The Generative AI Security Scoping Matrix. The further down, the more of the model you own, so the more you have to secure yourself.', 'Generative AI Security Scoping Matrix ยิ่งอยู่ล่าง ยิ่งเป็นเจ้าของโมเดลมาก จึงต้องดูแลความปลอดภัยเองมากขึ้น'],
      groups: [],
      nodes: [N('s1', 6, 4, 308, 24, ['Scope 1 · consumer app, e.g. a public chatbot', 'Scope 1 · แอปผู้บริโภค เช่น chatbot สาธารณะ'], 'plain', '', /scope 1|consumer/i),
        N('s2', 6, 31, 308, 24, ['Scope 2 · enterprise app with AI features (SaaS)', 'Scope 2 · แอปธุรกิจที่มีฟีเจอร์ AI (SaaS)'], 'user', '', /scope 2|enterprise app/i),
        N('s3', 6, 58, 308, 24, ['Scope 3 · your app on a pre-trained model', 'Scope 3 · แอปของคุณบนโมเดลที่เทรนแล้ว'], 'ai', '', /scope 3|pre-trained/i),
        N('s4', 6, 85, 308, 24, ['Scope 4 · a model fine-tuned on your data', 'Scope 4 · โมเดลที่ fine-tune ด้วยข้อมูลคุณ'], 'ai', '', /scope 4|fine-tun/i),
        N('s5', 6, 112, 308, 24, ['Scope 5 · a model you train yourself', 'Scope 5 · โมเดลที่เทรนเองทั้งหมด'], 'sec', '', /scope 5|self-trained/i)],
      edges: [] },

    aigov: { h: 116, cap: ['Governance tools for AI: keep records of what happened, prove compliance, and document models so others can trust them.', 'เครื่องมือ governance สำหรับ AI: เก็บบันทึกว่าเกิดอะไรขึ้น พิสูจน์ว่าเป็นไปตามข้อกำหนด และจัดทำเอกสารโมเดลให้ผู้อื่นเชื่อถือได้'],
      groups: [],
      nodes: [N('ct', 6, 4, 151, 24, ['CloudTrail · API calls', 'CloudTrail · การเรียก API'], 'mgmt', '', /cloudtrail/i),
        N('cf', 163, 4, 151, 24, ['Config · settings history', 'Config · ประวัติการตั้งค่า'], 'mgmt', '', /\bconfig\b/i),
        N('am', 6, 32, 151, 24, ['Audit Manager · evidence', 'Audit Manager · หลักฐาน'], 'mgmt', '', /audit manager/i),
        N('ar', 163, 32, 151, 24, ['Artifact · AWS reports', 'Artifact · รายงานของ AWS'], 'mgmt', '', /artifact/i),
        N('in', 6, 60, 151, 24, ['Inspector · vulnerabilities', 'Inspector · ช่องโหว่'], 'sec', '', /inspector/i),
        N('cl', 163, 60, 151, 24, ['Clarify · bias, explain', 'Clarify · bias, อธิบายผล'], 'ai', '', /clarify/i),
        N('mc', 6, 88, 151, 24, ['Model Cards · your models', 'Model Cards · โมเดลของคุณ'], 'ai', '', /model cards?/i),
        N('sc', 163, 88, 151, 24, ['AI Service Cards · AWS AI', 'AI Service Cards · AI ของ AWS'], 'ai', '', /service cards?/i)],
      edges: [] },

    sminfer: { h: 108, cap: ['SageMaker inference options: pick by traffic pattern, payload size and how fast you need the answer.', 'ตัวเลือก inference ของ SageMaker: เลือกตามรูปแบบทราฟฟิก ขนาดข้อมูล และความเร็วที่ต้องการ'],
      groups: [],
      nodes: [N('rt', 6, 4, 151, 48, ['Real-time\nsteady traffic, milliseconds', 'Real-time\nทราฟฟิกสม่ำเสมอ, มิลลิวินาที'], 'ai', '', /real-time/i),
        N('sl', 163, 4, 151, 48, ['Serverless\nidle gaps, no instances', 'Serverless\nมีช่วงว่าง, ไม่ต้องดูแลเครื่อง'], 'ai', '', /serverless/i),
        N('as', 6, 56, 151, 48, ['Asynchronous\nlarge files, minutes', 'Asynchronous\nไฟล์ใหญ่, ใช้เวลาหลายนาที'], 'ai', '', /asynchronous/i),
        N('bt', 163, 56, 151, 48, ['Batch transform\nwhole dataset, no endpoint', 'Batch transform\nทั้งชุดข้อมูล, ไม่มี endpoint'], 'ai', '', /batch transform/i)],
      edges: [] },

    // ---- ITIL 4 Foundation (only used by the ITIL course) ----
    itil_value: { h: 108, cap: ['A service creates value when it has enough utility (fit for purpose) and warranty (fit for use). Value is co-created with the consumer, weighing outcomes against costs and risks.', 'บริการสร้างคุณค่าเมื่อมีทั้ง utility (เหมาะกับวัตถุประสงค์) และ warranty (เหมาะกับการใช้งาน) คุณค่าสร้างร่วมกับผู้ใช้ โดยชั่งผลลัพธ์กับค่าใช้จ่ายและความเสี่ยง'],
      groups: [],
      nodes: [N('u', 6, 6, 130, 44, ['Utility\nfit for purpose', 'Utility\nเหมาะกับวัตถุประสงค์'], 'ai', '', /utility|purpose|functionality|features/i),
        N('w', 6, 58, 130, 44, ['Warranty\nfit for use', 'Warranty\nเหมาะกับการใช้งาน'], 'net', '', /warranty|availab|secur|capacity|continuity|fit for use/i),
        N('v', 176, 22, 138, 64, ['Value\noutcomes vs\ncosts and risks', 'คุณค่า\nผลลัพธ์เทียบกับ\nค่าใช้จ่ายและความเสี่ยง'], 'storage', '', /value|outcome|cost|risk|co-creat/i)],
      edges: [E('u', 'v'), E('w', 'v')] },

    itil_gp: { h: 120, cap: ['The seven ITIL guiding principles. They apply to almost any situation and work best when considered together.', 'หลักการชี้นำ 7 ข้อของ ITIL ใช้ได้เกือบทุกสถานการณ์ และได้ผลดีที่สุดเมื่อพิจารณาร่วมกัน'],
      groups: [],
      nodes: [N('a', 6, 4, 151, 24, ['Focus on value', 'Focus on value'], 'ai', '', /focus on value/i),
        N('b', 163, 4, 151, 24, ['Start where you are', 'Start where you are'], 'ai', '', /start where you are/i),
        N('c', 6, 32, 151, 24, ['Progress iteratively', 'Progress iteratively'], 'ai', '', /progress iteratively/i),
        N('d', 163, 32, 151, 24, ['Collaborate, be visible', 'Collaborate, be visible'], 'ai', '', /collaborate/i),
        N('e', 6, 60, 151, 24, ['Think holistically', 'Think holistically'], 'ai', '', /holistic/i),
        N('f', 163, 60, 151, 24, ['Keep it simple', 'Keep it simple'], 'ai', '', /keep it simple/i),
        N('g', 6, 88, 308, 26, ['Optimize, then automate', 'Optimize แล้วค่อย automate'], 'ai', '', /optimi[sz]e|automat/i)],
      edges: [] },

    itil_4d: { h: 150, cap: ['Every service needs all four dimensions balanced. External PESTLE factors (political, economic, social, technological, legal, environmental) affect all of them.', 'ทุกบริการต้องสมดุลทั้ง 4 มิติ และปัจจัยภายนอก PESTLE (การเมือง เศรษฐกิจ สังคม เทคโนโลยี กฎหมาย สิ่งแวดล้อม) มีผลต่อทุกมิติ'],
      groups: [G(4, 4, 312, 142, ['External factors: PESTLE', 'ปัจจัยภายนอก: PESTLE'], 'dash', /pestle|political|external/i)],
      nodes: [N('op', 14, 24, 130, 40, ['Organizations\nand people', 'Organizations\nand people'], 'user', '', /organizations and people|culture|roles|skills|staff/i),
        N('it', 176, 24, 130, 40, ['Information\nand technology', 'Information\nand technology'], 'data', '', /information and technology|knowledge|tools/i),
        N('ps', 14, 98, 130, 40, ['Partners\nand suppliers', 'Partners\nand suppliers'], 'net', '', /partners and suppliers|outsourc|supplier/i),
        N('vs', 176, 98, 130, 40, ['Value streams\nand processes', 'Value streams\nand processes'], 'compute', '', /value streams and processes|workflow|activities/i),
        N('c', 112, 70, 96, 24, ['Services', 'บริการ'], 'storage')],
      edges: [] },

    itil_svs: { h: 168, cap: ['The service value system turns opportunity and demand into value. Inside it, the six value chain activities are combined into value streams, guided by the other SVS components.', 'Service value system เปลี่ยน opportunity และ demand ให้เป็นคุณค่า ภายในมี 6 กิจกรรมของ value chain ที่นำมาเรียงเป็น value stream โดยมีองค์ประกอบอื่นของ SVS คอยชี้นำ'],
      groups: [G(86, 4, 148, 124, ['Service value chain', 'Service value chain'], 'solid', /value chain|activit/i)],
      nodes: [N('in', 6, 44, 70, 44, ['Opportunity\n+ demand', 'Opportunity\n+ demand'], 'user', '', /opportunity|demand|input/i),
        N('p', 94, 22, 64, 28, 'Plan', 'mgmt', '', /\bplan\b/i), N('i', 162, 22, 64, 28, 'Improve', 'mgmt', '', /improve/i),
        N('e', 94, 54, 64, 28, 'Engage', 'mgmt', '', /engage/i), N('d', 162, 54, 64, 28, ['Design +\ntransition', 'Design +\ntransition'], 'mgmt', '', /design and transition/i),
        N('o', 94, 86, 64, 28, ['Obtain/build', 'Obtain/build'], 'mgmt', '', /obtain/i), N('s', 162, 86, 64, 28, ['Deliver +\nsupport', 'Deliver +\nsupport'], 'mgmt', '', /deliver and support/i),
        N('out', 244, 44, 70, 44, ['Value', 'คุณค่า'], 'storage', '', /^value$|output of the/i),
        N('c', 6, 136, 308, 28, ['Guiding principles · governance · practices · continual improvement', 'Guiding principles · governance · practices · continual improvement'], 'plain', '', /governance|guiding principles|continual improvement|practices/i)],
      edges: [E('in', 'e'), E('s', 'out')] },

    itil_prac: { h: 230, cap: ['The 15 practices you need to know the purpose of. The seven at the bottom, from continual improvement down, are tested in more detail.', 'Practice 15 ตัวที่ต้องรู้วัตถุประสงค์ ส่วน 7 ตัวด้านล่าง ตั้งแต่ continual improvement ลงมา ออกสอบละเอียดกว่า'],
      groups: [],
      nodes: [N('a', 6, 4, 151, 22, ['Info security · protect', 'Info security · ปกป้อง'], 'sec', '', /information security/i),
        N('b', 163, 4, 151, 22, ['Relationship · stakeholders', 'Relationship · ผู้เกี่ยวข้อง'], 'user', '', /relationship management/i),
        N('c', 6, 30, 151, 22, ['Supplier · suppliers', 'Supplier · ซัพพลายเออร์'], 'net', '', /supplier management/i),
        N('d', 163, 30, 151, 22, ['IT asset · lifecycle', 'IT asset · วงจรชีวิต'], 'storage', '', /it asset/i),
        N('e', 6, 56, 151, 22, ['Monitoring · events', 'Monitoring · event'], 'mgmt', '', /monitoring|event/i),
        N('f', 163, 56, 151, 22, ['Release · make available', 'Release · พร้อมใช้งาน'], 'compute', '', /release/i),
        N('g', 6, 82, 151, 22, ['Configuration · CIs', 'Configuration · CI'], 'data', '', /configuration/i),
        N('h', 163, 82, 151, 22, ['Deployment · move to live', 'Deployment · ขึ้นระบบจริง'], 'compute', '', /deployment/i),
        N('i', 6, 112, 151, 22, ['Continual improvement', 'Continual improvement'], 'ai', '', /continual improvement/i),
        N('j', 163, 112, 151, 22, ['Change · authorize', 'Change · อนุมัติ'], 'ai', '', /change/i),
        N('k', 6, 138, 151, 22, ['Incident · restore', 'Incident · กู้คืน'], 'ai', '', /incident/i),
        N('l', 163, 138, 151, 22, ['Problem · causes', 'Problem · ต้นเหตุ'], 'ai', '', /problem/i),
        N('m', 6, 164, 151, 22, ['Service request · requests', 'Service request · คำขอ'], 'ai', '', /service request/i),
        N('n', 163, 164, 151, 22, ['Service desk · contact', 'Service desk · จุดติดต่อ'], 'ai', '', /service desk/i),
        N('o', 6, 190, 308, 22, ['Service level · targets', 'Service level · เป้าหมาย'], 'ai', '', /service level/i)],
      edges: [] },

    itil_ipc: { h: 148, cap: ['Incident management restores service fast. Problem management finds causes and manages workarounds and known errors. The permanent fix goes through change enablement.', 'Incident management กู้คืนบริการให้เร็ว Problem management หาต้นเหตุและจัดการ workaround และ known error ส่วนการแก้ถาวรต้องผ่าน change enablement'],
      groups: [],
      nodes: [N('i', 6, 6, 92, 56, ['Incident\nrestore\nservice fast', 'Incident\nกู้คืนบริการ\nให้เร็ว'], 'sec', '', /incident|restor/i),
        N('p', 114, 6, 92, 56, ['Problem\nfind the cause,\nworkaround', 'Problem\nหาต้นเหตุ,\nworkaround'], 'mgmt', '', /problem|cause|workaround|known error/i),
        N('c', 222, 6, 92, 56, ['Change\npermanent\nfix', 'Change\nแก้ไข\nถาวร'], 'ai', '', /change/i),
        N('r', 6, 86, 308, 26, ['Service request: a normal request, not a failure', 'Service request: คำขอปกติ ไม่ใช่ความล้มเหลว'], 'user', '', /service request|request/i),
        N('d', 6, 116, 308, 26, ['Service desk: single point of contact for both', 'Service desk: จุดติดต่อเดียวสำหรับทั้งสองแบบ'], 'user', '', /service desk|contact/i)],
      edges: [E('i', 'p'), E('p', 'c')] },

    itil_chg: { h: 92, cap: ['Three types of change. Even emergency changes are assessed and authorized, just faster.', 'การเปลี่ยนแปลง 3 แบบ แม้ emergency change ก็ยังต้องประเมินและอนุมัติ เพียงแต่เร็วกว่า'],
      groups: [],
      nodes: [N('s', 6, 4, 308, 26, ['Standard · low risk, pre-authorized', 'Standard · ความเสี่ยงต่ำ อนุมัติล่วงหน้า'], 'storage', '', /standard/i),
        N('n', 6, 34, 308, 26, ['Normal · assessed and authorized by a change authority', 'Normal · ประเมินและอนุมัติโดย change authority'], 'net', '', /normal|change authority/i),
        N('e', 6, 64, 308, 26, ['Emergency · needed now, fast-track approval', 'Emergency · ต้องทำทันที อนุมัติแบบเร่งด่วน'], 'sec', '', /emergency/i)],
      edges: [] },

    itil_ci: { h: 200, cap: ['The continual improvement model. It loops: after checking results, keep the momentum and start again.', 'โมเดล continual improvement วนเป็นรอบ: หลังตรวจผลแล้ว รักษาแรงขับเคลื่อนและเริ่มรอบใหม่'],
      groups: [],
      nodes: [N('a', 6, 4, 308, 24, ['1 · What is the vision?', '1 · What is the vision?'], 'mgmt', '', /vision/i),
        N('b', 6, 32, 308, 24, ['2 · Where are we now? (baseline)', '2 · Where are we now? (baseline)'], 'mgmt', '', /where are we now/i),
        N('c', 6, 60, 308, 24, ['3 · Where do we want to be? (targets)', '3 · Where do we want to be? (เป้าหมาย)'], 'mgmt', '', /where do we want/i),
        N('d', 6, 88, 308, 24, ['4 · How do we get there? (plan)', '4 · How do we get there? (แผน)'], 'mgmt', '', /how do we get there/i),
        N('e', 6, 116, 308, 24, ['5 · Take action', '5 · Take action'], 'mgmt', '', /take action/i),
        N('f', 6, 144, 308, 24, ['6 · Did we get there? (measure)', '6 · Did we get there? (วัดผล)'], 'mgmt', '', /did we get there/i),
        N('g', 6, 172, 308, 24, ['7 · How do we keep the momentum going?', '7 · How do we keep the momentum going?'], 'mgmt', '', /momentum/i)],
      edges: [] },

    // ---- ITIL 4: one idea per diagram, so lessons don't repeat the same picture ----
    itil_roles: { h: 124, cap: ['Three service consumer roles. One person can hold several, for example someone buying their own phone plan.', 'บทบาทของผู้ใช้บริการ 3 แบบ คนเดียวอาจมีหลายบทบาท เช่นคนที่ซื้อแพ็กเกจโทรศัพท์ให้ตัวเอง'],
      groups: [G(4, 4, 312, 88, ['Service consumer', 'ผู้ใช้บริการ'], 'solid')],
      nodes: [N('c', 12, 26, 96, 56, ['Customer\ndefines needs,\nowns outcomes', 'Customer\nกำหนดความต้องการ\nรับผิดชอบผลลัพธ์'], 'user', '', /customer/i),
        N('u', 112, 26, 96, 56, ['User\nuses the\nservice', 'User\nผู้ใช้\nบริการ'], 'user', '', /\buser/i),
        N('s', 212, 26, 96, 56, ['Sponsor\napproves the\nbudget', 'Sponsor\nอนุมัติ\nงบประมาณ'], 'user', '', /sponsor/i),
        N('n', 6, 98, 308, 22, ['One person can hold several roles', 'คนเดียวมีได้หลายบทบาท'], 'plain', '', /same person|several/i)],
      edges: [] },

    itil_offer: { h: 118, cap: ['A service offering can combine goods, access to resources and service actions, built from the provider’s products.', 'Service offering อาจรวม goods การเข้าถึงทรัพยากร และ service action ซึ่งสร้างจาก product ของผู้ให้บริการ'],
      groups: [G(4, 4, 312, 84, ['Service offering', 'Service offering'], 'solid')],
      nodes: [N('g', 12, 26, 96, 54, ['Goods\nowned by the\nconsumer', 'Goods\nโอนกรรมสิทธิ์\nให้ผู้ใช้'], 'storage', '', /goods/i),
        N('a', 112, 26, 96, 54, ['Access\nprovider keeps\nownership', 'Access\nผู้ให้บริการ\nยังเป็นเจ้าของ'], 'net', '', /access to resources/i),
        N('s', 212, 26, 96, 54, ['Service actions\ndone for the\nconsumer', 'Service action\nงานที่ทำ\nให้ผู้ใช้'], 'compute', '', /service action/i),
        N('p', 6, 94, 308, 22, ['Built from a product: the provider’s resources', 'สร้างจาก product: ทรัพยากรของผู้ให้บริการ'], 'plain', '', /product/i)],
      edges: [] },

    itil_outcome: { h: 116, cap: ['An activity produces outputs; stakeholders care about the outcomes they enable. Services also remove some costs and risks, and impose others.', 'กิจกรรมสร้าง output ส่วนผู้มีส่วนได้ส่วนเสียสนใจ outcome ที่เกิดจาก output นั้น บริการยังลดค่าใช้จ่ายและความเสี่ยงบางอย่าง และเพิ่มบางอย่าง'],
      groups: [],
      nodes: [N('a', 6, 6, 88, 42, ['Activity', 'กิจกรรม'], 'plain'),
        N('o', 116, 6, 88, 42, ['Output\na deliverable', 'Output\nสิ่งที่ส่งมอบ'], 'compute', '', /output|deliverable|report itself/i),
        N('r', 226, 6, 88, 42, ['Outcome\na result wanted', 'Outcome\nผลลัพธ์ที่ต้องการ'], 'storage', '', /outcome|result for a stakeholder/i),
        N('c', 6, 62, 151, 48, ['Costs\nremoved or imposed', 'ค่าใช้จ่าย\nลดลง หรือ เพิ่มขึ้น'], 'mgmt', '', /\bcosts?\b/i),
        N('k', 163, 62, 151, 48, ['Risks\nremoved or imposed', 'ความเสี่ยง\nลดลง หรือ เพิ่มขึ้น'], 'sec', '', /\brisks?\b|disruption/i)],
      edges: [E('a', 'o'), E('o', 'r')] },

    itil_rel: { h: 128, cap: ['In a service relationship, the provider provides, the consumer consumes, and both manage the relationship together. Value is co-created.', 'ใน service relationship ผู้ให้บริการให้บริการ ผู้ใช้ใช้บริการ และทั้งสองร่วมกันจัดการความสัมพันธ์ คุณค่าจึงสร้างร่วมกัน'],
      groups: [],
      nodes: [N('p', 6, 22, 80, 64, ['Service\nprovider', 'ผู้ให้\nบริการ'], 'compute'),
        N('a', 98, 6, 124, 26, ['Service provision', 'Service provision'], 'compute', '', /provision/i),
        N('m', 98, 40, 124, 28, ['Relationship mgmt', 'Relationship mgmt'], 'mgmt', '', /relationship management/i),
        N('b', 98, 76, 124, 26, ['Service consumption', 'Service consumption'], 'user', '', /consumption/i),
        N('c', 234, 22, 80, 64, ['Service\nconsumer', 'ผู้ใช้\nบริการ'], 'user'),
        N('v', 6, 106, 308, 20, ['Value is co-created by both', 'คุณค่าสร้างร่วมกันทั้งสองฝ่าย'], 'storage', '', /co-creat|together|capabilities|means of enabling/i)],
      edges: [] },

    itil_iter: { h: 100, cap: ['Progress iteratively with feedback: deliver in small steps, learn from each, and adjust before the next one.', 'Progress iteratively with feedback: ส่งมอบทีละขั้นเล็กๆ เรียนรู้จากแต่ละขั้น แล้วปรับก่อนขั้นต่อไป'],
      groups: [],
      nodes: [N('a', 6, 8, 70, 40, ['Step 1', 'ขั้นที่ 1'], 'ai'), N('b', 88, 8, 70, 40, ['Step 2', 'ขั้นที่ 2'], 'ai'), N('c', 170, 8, 70, 40, ['Step 3', 'ขั้นที่ 3'], 'ai'),
        N('g', 252, 8, 62, 40, ['Goal', 'เป้าหมาย'], 'storage'),
        N('f', 6, 70, 308, 24, ['Each step: deliver, get feedback, adjust', 'ทุกขั้น: ส่งมอบ รับ feedback แล้วปรับ'], 'plain', '', /feedback|iterat|small/i)],
      edges: [E('a', 'b'), E('b', 'c'), E('c', 'g')] },

    itil_auto: { h: 100, cap: ['Optimize and automate: simplify and improve the work first, then automate it. Automating a poor process just makes the waste faster.', 'Optimize and automate: ทำงานให้ง่ายและดีขึ้นก่อน แล้วจึงทำให้อัตโนมัติ การทำกระบวนการที่แย่ให้อัตโนมัติก็แค่ทำความสูญเปล่าเร็วขึ้น'],
      groups: [],
      nodes: [N('a', 6, 8, 70, 40, ['Today’s\nprocess', 'กระบวนการ\nตอนนี้'], 'plain'), N('b', 88, 8, 70, 40, ['Simplify', 'ทำให้ง่าย'], 'ai', '', /simplif/i),
        N('c', 170, 8, 70, 40, ['Optimize', 'Optimize'], 'ai', '', /optimi[sz]e it first|optimi[sz]e/i), N('d', 252, 8, 62, 40, ['Automate', 'Automate'], 'compute', '', /^automate$/i),
        N('f', 6, 70, 308, 24, ['Don’t automate waste', 'อย่าทำความสูญเปล่าให้อัตโนมัติ'], 'sec')],
      edges: [E('a', 'b'), E('b', 'c'), E('c', 'd')] },

    itil_start: { h: 100, cap: ['Start where you are: look at the current state directly, keep what already works, and improve the rest.', 'Start where you are: ดูสภาพปัจจุบันด้วยตัวเอง เก็บสิ่งที่ใช้ได้ไว้ แล้วปรับปรุงส่วนที่เหลือ'],
      groups: [],
      nodes: [N('a', 6, 8, 92, 44, ['Observe the\ncurrent state', 'ดูสภาพ\nปัจจุบัน'], 'mgmt', '', /observ|directly/i),
        N('b', 114, 8, 92, 44, ['Keep what\nworks', 'เก็บสิ่งที่\nใช้ได้'], 'storage', '', /start where you are|reuse|keep/i),
        N('c', 222, 8, 92, 44, ['Improve\nthe rest', 'ปรับปรุง\nส่วนที่เหลือ'], 'ai'),
        N('f', 6, 70, 308, 24, ['Measure directly, not only from reports', 'วัดจากของจริง ไม่ใช่แค่จากรายงาน'], 'plain')],
      edges: [E('a', 'b'), E('b', 'c')] },

    itil_svc: { h: 176, cap: ['The six service value chain activities and what each is for. They are combined in different orders as value streams.', 'กิจกรรม 6 อย่างของ service value chain และหน้าที่ของแต่ละกิจกรรม นำมาเรียงต่างกันได้เป็น value stream'],
      groups: [],
      nodes: [N('p', 6, 4, 151, 40, ['Plan\nshared vision, direction', 'Plan\nวิสัยทัศน์และทิศทาง'], 'mgmt', '', /\bplan\b/i),
        N('i', 163, 4, 151, 40, ['Improve\ncontinual improvement', 'Improve\nปรับปรุงต่อเนื่อง'], 'mgmt', '', /improve/i),
        N('e', 6, 48, 151, 40, ['Engage\nstakeholder relationships', 'Engage\nความสัมพันธ์กับผู้เกี่ยวข้อง'], 'user', '', /engage/i),
        N('d', 163, 48, 151, 40, ['Design and transition\nquality, cost, time', 'Design and transition\nคุณภาพ ค่าใช้จ่าย เวลา'], 'ai', '', /design and transition/i),
        N('o', 6, 92, 151, 40, ['Obtain/build\ncomponents ready', 'Obtain/build\nเตรียมองค์ประกอบ'], 'compute', '', /obtain/i),
        N('s', 163, 92, 151, 40, ['Deliver and support\nrun live services', 'Deliver and support\nดูแลบริการจริง'], 'compute', '', /deliver and support/i),
        N('v', 6, 140, 308, 30, ['Value streams combine them in any order', 'Value stream นำมาเรียงลำดับใดก็ได้'], 'plain', '', /value stream|same fixed order|six/i)],
      edges: [] },

    itil_terms: { h: 192, cap: ['Key ITIL terms. The flow from event to incident to problem to known error is a common exam trap.', 'คำศัพท์สำคัญของ ITIL ลำดับจาก event ไป incident ไป problem ไป known error มักเป็นกับดักในข้อสอบ'],
      groups: [],
      nodes: [N('e', 6, 4, 308, 24, ['Event · a change of state that matters', 'Event · การเปลี่ยนสถานะที่มีความสำคัญ'], 'mgmt', '', /\bevent\b|change of state/i),
        N('i', 6, 31, 308, 24, ['Incident · an unplanned interruption', 'Incident · การหยุดชะงักที่ไม่ได้วางแผน'], 'sec', '', /incident\b(?!s)|unplanned interruption/i),
        N('p', 6, 58, 308, 24, ['Problem · a cause of incidents', 'Problem · ต้นเหตุของ incident'], 'mgmt', '', /^a cause|problem\b(?! that)/i),
        N('k', 6, 85, 308, 24, ['Known error · analyzed, not yet fixed', 'Known error · วิเคราะห์แล้ว ยังไม่แก้'], 'mgmt', '', /known error|analyzed but/i),
        N('c', 6, 112, 308, 24, ['Change · add, modify or remove', 'Change · เพิ่ม แก้ไข หรือลบ'], 'ai', '', /addition, modification|\bchange\b/i),
        N('ci', 6, 139, 308, 24, ['Configuration item · managed to deliver a service', 'Configuration item · สิ่งที่ต้องจัดการเพื่อส่งมอบบริการ'], 'data', '', /configuration item|component that needs/i),
        N('a', 6, 166, 308, 24, ['IT asset · has financial value', 'IT asset · มีมูลค่าทางการเงิน'], 'storage', '', /it asset|financially/i)],
      edges: [] },

    itil_reldep: { h: 104, cap: ['Deployment moves components into live environments; release makes features available to users. Code can be deployed but switched off until it is released.', 'Deployment ย้ายองค์ประกอบเข้าสภาพแวดล้อมจริง ส่วน release ทำให้ฟีเจอร์พร้อมให้ผู้ใช้ใช้ โค้ดอาจ deploy ไว้แต่ปิดอยู่จนกว่าจะ release'],
      groups: [],
      nodes: [N('b', 6, 8, 80, 44, ['Built and\ntested', 'สร้างและ\nทดสอบแล้ว'], 'plain'),
        N('d', 106, 8, 96, 44, ['Deployment\nmoved to live', 'Deployment\nย้ายขึ้นระบบจริง'], 'compute', '', /deployment|move .*live|moves new/i),
        N('r', 222, 8, 92, 44, ['Release\nusers can\nuse it', 'Release\nผู้ใช้\nใช้ได้'], 'storage', '', /release|available/i),
        N('n', 6, 70, 308, 28, ['Two practices, can happen at different times', 'สอง practice เกิดคนละเวลาได้'], 'plain', '', /same practice/i)],
      edges: [E('b', 'd'), E('d', 'r')] },

    itil_prio: { h: 132, cap: ['Incidents are prioritized by business impact and urgency. Simple ones are fixed with scripts or self-help; complex ones may need swarming.', 'Incident จัดลำดับความสำคัญตามผลกระทบต่อธุรกิจและความเร่งด่วน งานง่ายแก้ด้วยสคริปต์หรือ self-help ส่วนงานซับซ้อนอาจใช้ swarming'],
      groups: [],
      nodes: [N('h1', 82, 4, 112, 22, ['Urgent', 'เร่งด่วน'], 'plain'), N('h2', 202, 4, 112, 22, ['Can wait', 'รอได้'], 'plain'),
        N('r1', 6, 30, 70, 30, ['High\nimpact', 'กระทบ\nมาก'], 'plain'), N('r2', 6, 64, 70, 30, ['Low\nimpact', 'กระทบ\nน้อย'], 'plain'),
        N('p1', 82, 30, 112, 30, ['Priority 1', 'ลำดับ 1'], 'sec', '', /impact|urgency|prioriti/i), N('p2', 202, 30, 112, 30, ['Priority 2', 'ลำดับ 2'], 'mgmt'),
        N('p3', 82, 64, 112, 30, ['Priority 2', 'ลำดับ 2'], 'mgmt'), N('p4', 202, 64, 112, 30, ['Priority 3', 'ลำดับ 3'], 'plain'),
        N('s', 6, 102, 151, 26, ['Simple: scripts, self-help', 'งานง่าย: สคริปต์, self-help'], 'user', '', /script|self-help/i),
        N('w', 163, 102, 151, 26, ['Complex: swarming', 'งานซับซ้อน: swarming'], 'ai', '', /swarming|many stakeholders/i)],
      edges: [] },

    itil_pm: { h: 128, cap: ['Problem management works in three phases. Workarounds keep services usable meanwhile; the permanent fix goes through change enablement.', 'Problem management มี 3 ขั้น ระหว่างนั้น workaround ช่วยให้บริการยังใช้ได้ ส่วนการแก้ถาวรต้องผ่าน change enablement'],
      groups: [],
      nodes: [N('a', 6, 6, 96, 56, ['Identification\ntrends,\nincidents', 'Identification\nแนวโน้ม,\nincident'], 'mgmt', '', /identification|before any incident|trends/i),
        N('b', 112, 6, 96, 56, ['Control\nanalyze,\nworkaround', 'Control\nวิเคราะห์,\nworkaround'], 'mgmt', '', /problem control|workaround/i),
        N('c', 218, 6, 96, 56, ['Error control\nknown errors,\nfixes', 'Error control\nknown error,\nวิธีแก้'], 'mgmt', '', /error control|known error/i),
        N('f', 6, 76, 308, 46, ['Permanent fix\nthrough change enablement', 'แก้ถาวร\nผ่าน change enablement'], 'ai', '', /change enablement|permanent fix/i)],
      edges: [E('a', 'b'), E('b', 'c'), E('c', 'f')] },

    itil_sd: { h: 150, cap: ['The service desk is the single point of contact. It takes incidents and service requests through many channels, and can be local or virtual.', 'Service desk เป็นจุดติดต่อเดียว รับ incident และ service request ผ่านหลายช่องทาง และเป็นแบบ local หรือ virtual ก็ได้'],
      groups: [],
      nodes: [N('c1', 6, 4, 58, 24, ['Phone', 'โทร'], 'user', '', /phone/i), N('c2', 68, 4, 58, 24, ['Chat', 'แชต'], 'user', '', /chat/i),
        N('c3', 130, 4, 58, 24, ['Email', 'อีเมล'], 'user'), N('c4', 192, 4, 58, 24, ['Portal', 'พอร์ทัล'], 'user', '', /portal|self-service/i), N('c5', 254, 4, 60, 24, ['Walk-in', 'Walk-in'], 'user'),
        N('d', 60, 46, 200, 40, ['Service desk\nempathy, one point of contact', 'Service desk\nเข้าใจผู้ใช้ จุดติดต่อเดียว'], 'net', '', /service desk|empathy|virtual|single point/i),
        N('i', 6, 104, 151, 40, ['Incidents\nsomething broke', 'Incident\nมีบางอย่างเสีย'], 'sec'),
        N('r', 163, 104, 151, 40, ['Service requests\nnormal, predefined', 'Service request\nคำขอปกติที่กำหนดไว้'], 'storage', '', /service request|access to a shared|standardized/i)],
      edges: [E('c3', 'd'), E('d', 'i'), E('d', 'r')] },

    itil_sla: { h: 120, cap: ['The watermelon effect: every SLA target is green, but customers are unhappy. Check outcomes and ask customers, not only the metrics.', 'Watermelon effect: เป้าหมาย SLA เขียวทุกข้อ แต่ลูกค้าไม่พอใจ ต้องดูผลลัพธ์และถามลูกค้าด้วย ไม่ใช่ดูแค่ตัวชี้วัด'],
      groups: [G(4, 4, 312, 76, ['SLA report: all targets met', 'รายงาน SLA: ผ่านทุกเป้าหมาย'], 'solid', /sla|service level agreement|agreement/i)],
      nodes: [N('u', 70, 28, 180, 44, ['Customers\nare unhappy', 'ลูกค้า\nไม่พอใจ'], 'sec', '', /watermelon|unhappy/i),
        N('f', 6, 88, 308, 28, ['Ask customers: surveys, regular talks', 'ถามลูกค้า: แบบสอบถาม คุยกันสม่ำเสมอ'], 'user', '', /customer engagement|feedback|surveys/i)],
      edges: [] },

    // ---- Associate courses (Developer, CloudOps) ----
    ddbkeys: { h: 186, cap: ['The partition key decides where an item lives: Query needs it, Scan reads the whole table. A GSI gives a new partition key; an LSI keeps it and adds a new sort key.', 'Partition key กำหนดว่ารายการอยู่ที่ไหน Query ต้องระบุ partition key ส่วน Scan อ่านทั้งตาราง GSI ให้ partition key ใหม่ ส่วน LSI ใช้ partition key เดิมแต่เพิ่ม sort key ใหม่'],
      groups: [G(6, 6, 308, 94, ['DynamoDB table', 'ตาราง DynamoDB'], 'solid')],
      nodes: [N('pk', 14, 24, 96, 32, ['Partition key\n(which partition)', 'Partition key\n(เลือก partition)'], 'db', '', /partition key|^partition$/i),
        N('sk', 116, 24, 86, 32, ['Sort key\n(order inside)', 'Sort key\n(เรียงข้างใน)'], 'db', '', /sort key|range key/i),
        N('at', 208, 24, 98, 32, ['Other attributes', 'Attribute อื่นๆ'], 'plain', '', /projection|attribute/i),
        N('q', 14, 64, 144, 28, ['Query: one partition key ✓', 'Query: ระบุ partition key ✓'], 'compute', '', /\bquery\b|lastevaluatedkey/i),
        N('s', 164, 64, 142, 28, ['Scan: whole table ✗', 'Scan: อ่านทั้งตาราง ✗'], 'sec', '', /\bscan\b/i),
        N('gsi', 6, 110, 151, 40, ['GSI: new partition key\nadd any time', 'GSI: partition key ใหม่\nเพิ่มได้ทุกเมื่อ'], 'net', '', /global secondary|\bgsi\b/i),
        N('lsi', 163, 110, 151, 40, ['LSI: same partition key\nnew sort key, at creation', 'LSI: partition key เดิม\nsort key ใหม่ ตอนสร้างตาราง'], 'net', '', /local secondary|\blsi\b/i),
        N('cap', 6, 158, 308, 24, ['1 RCU = one 4 KB strong read · 1 WCU = one 1 KB write', '1 RCU = อ่าน strong 4 KB · 1 WCU = เขียน 1 KB'], 'plain', '', /^\d+$|strongly consistent|capacity unit/i)],
      edges: [] },

    ddbwrite: { h: 132, cap: ['A condition expression writes only when a check passes (optimistic locking). Transactions are all-or-nothing. TTL deletes expired items for free.', 'Condition expression เขียนเฉพาะเมื่อเงื่อนไขผ่าน (optimistic locking) Transaction ทำทั้งหมดหรือไม่ทำเลย TTL ลบรายการที่หมดอายุให้ฟรี'],
      groups: [],
      nodes: [N('app', 6, 46, 70, 40, ['App\nwrites', 'แอป\nเขียนข้อมูล'], 'user', 'user'),
        N('cond', 104, 6, 210, 36, ['Condition expression: only if\nstock > 0 or version matches', 'Condition expression: เฉพาะเมื่อ\nstock > 0 หรือ version ตรงกัน'], 'db', '', /condition|version|optimistic/i),
        N('tx', 104, 48, 210, 36, ['TransactWriteItems: several\nitems, all-or-nothing', 'TransactWriteItems: หลายรายการ\nทำทั้งหมดหรือไม่ทำเลย'], 'db', '', /transact/i),
        N('ttl', 104, 90, 210, 36, ['Time to Live: expired items\ndeleted automatically', 'Time to Live: รายการหมดอายุ\nถูกลบอัตโนมัติ'], 'db', '', /time to live|\bttl\b/i)],
      edges: [E('app', 'cond'), E('app', 'tx'), E('app', 'ttl', '', { dash: true })] },

    apigw: { h: 156, cap: ['API Gateway checks who is calling, limits how often, reshapes requests and forwards them. A backend slower than the integration timeout (29 s by default) gives a 504.', 'API Gateway ตรวจว่าใครเรียก จำกัดความถี่ ปรับรูปคำขอแล้วส่งต่อ ถ้า backend ช้ากว่า integration timeout (ค่าเริ่มต้น 29 วินาที) จะได้ 504'],
      groups: [],
      nodes: [N('auth', 6, 4, 308, 26, ['Authorizer: IAM (SigV4) · Cognito · Lambda', 'Authorizer: IAM (SigV4) · Cognito · Lambda'], 'sec', 'lock', /sigv4|signature|authoriz|cognito/i),
        N('c', 6, 50, 66, 48, ['Client\nretries with\nbackoff', 'Client\nretry แบบ\nbackoff'], 'user', '', /backoff|retr/i),
        N('gw', 96, 44, 128, 60, ['API Gateway\nthrottling · CORS\nmapping templates', 'API Gateway\nthrottling · CORS\nmapping template'], 'net', '', /api gateway|\bcors\b|mapping template/i),
        N('be', 248, 50, 66, 48, ['Lambda or\nbackend', 'Lambda หรือ\nbackend'], 'compute', '', /backend|integration|timeout/i),
        N('plan', 6, 116, 151, 34, ['Usage plan + API key\nrate limit · quota', 'Usage plan + API key\nจำกัดอัตรา · โควตา'], 'plain', '', /usage plan|api key|quota/i),
        N('st', 163, 116, 151, 34, ['Stages: dev, prod\nstage variables', 'Stage: dev, prod\nstage variables'], 'plain', '', /stage/i)],
      edges: [E('c', 'gw'), E('gw', 'be', ['timeout → 504', 'timeout → 504'], { at: [236, 40] })] },

    cognito: { h: 142, cap: ['A user pool signs users in and returns tokens (ID, access, refresh) that API Gateway can check. An identity pool swaps a token for temporary AWS credentials.', 'User pool ให้ผู้ใช้ล็อกอินและคืน token (ID, access, refresh) ที่ API Gateway ตรวจได้ ส่วน identity pool แลก token เป็น AWS credentials ชั่วคราว'],
      groups: [],
      nodes: [N('u', 6, 52, 56, 36, ['User', 'ผู้ใช้'], 'user', 'user'),
        N('up', 88, 6, 112, 48, ['User pool\nsign-in → tokens', 'User pool\nล็อกอิน → token'], 'sec', '', /user pools?|jwt|id token|access token|refresh token|sign.?in|sign.?up|hosted ui/i),
        N('ip', 88, 88, 112, 48, ['Identity pool\ntoken → AWS creds', 'Identity pool\ntoken → AWS creds'], 'sec', '', /identity pools?|federated|temporary|guest|unauthenticated/i),
        N('api', 226, 6, 88, 48, ['API Gateway\nCognito\nauthorizer', 'API Gateway\nCognito\nauthorizer'], 'net', '', /authorizer|api gateway/i),
        N('aws', 226, 88, 88, 48, ['S3, DynamoDB\nvia IAM role', 'S3, DynamoDB\nผ่าน IAM role'], 'storage', '', /iam role|\bs3\b|dynamodb/i)],
      edges: [E('u', 'up', ['sign in', 'ล็อกอิน'], { at: [62, 30] }), E('up', 'api', ['token', 'token']), E('up', 'ip', ['token', 'token'], { at: [164, 74] }), E('ip', 'aws', ['temp creds', 'creds ชั่วคราว'], { at: [213, 84] })] },

    cfn: { h: 168, cap: ['A template becomes a stack. A change set previews an update, drift detection finds changes made by hand, and StackSets deploy one template to many accounts and Regions.', 'Template กลายเป็น stack, change set ให้ดูก่อนอัปเดต, drift detection หาการแก้ด้วยมือ และ StackSets ติดตั้ง template เดียวไปหลายบัญชีและหลาย Region'],
      groups: [G(6, 6, 118, 156, ['Template (or CDK, SAM)', 'Template (หรือ CDK, SAM)'], 'solid', /template|\bcdk\b|cloud development kit|\bsam\b/i)],
      nodes: [N('pa', 14, 24, 102, 22, 'Parameters', 'mgmt', '', /parameters/i), N('ma', 14, 50, 102, 22, ['Mappings', 'Mappings'], 'mgmt', '', /mappings|findinmap/i),
        N('re', 14, 76, 102, 22, ['Resources', 'Resources'], 'mgmt', '', /deletionpolicy|creationpolicy|cfn-/i), N('ou', 14, 102, 102, 22, ['Outputs / Export', 'Outputs / Export'], 'mgmt', '', /outputs?|export|importvalue/i),
        N('tr', 14, 128, 102, 22, ['Transform (SAM)', 'Transform (SAM)'], 'mgmt', '', /transform/i),
        N('cs', 146, 14, 78, 42, ['Change set\n(preview)', 'Change set\n(ดูก่อน)'], 'plain', '', /change sets?/i),
        N('st', 146, 100, 78, 52, ['Stack\nrolls back\non failure', 'Stack\nrollback เมื่อ\nล้มเหลว'], 'compute', '', /\bstack\b|rollback|resource import/i),
        N('ss', 240, 6, 74, 46, ['StackSets\naccounts ×\nRegions', 'StackSets\nหลายบัญชี ×\nRegion'], 'net', '', /stacksets/i),
        N('dr', 240, 62, 74, 36, ['Drift\ndetection', 'Drift\ndetection'], 'sec', '', /drift/i),
        N('pr', 240, 108, 74, 54, ['Stack policy ·\ntermination\nprotection', 'Stack policy ·\ntermination\nprotection'], 'sec', '', /stack policy|termination protection|retain/i)],
      edges: [E('re', 'cs'), E('cs', 'st', ['execute', 'execute']), E('st', 'dr', '', { dash: true }), E('st', 'pr', '', { dash: true })] },

    ssm: { h: 166, cap: ['Systems Manager reaches a fleet through the SSM Agent, with no SSH: run commands, patch on a schedule, keep a set state, run runbooks and store settings.', 'Systems Manager เข้าถึงเครื่องทั้งหมดผ่าน SSM Agent โดยไม่ต้อง SSH: รันคำสั่ง แพตช์ตามตาราง คุมสถานะ รัน runbook และเก็บค่าตั้ง'],
      groups: [],
      nodes: [N('ssm', 90, 4, 140, 28, 'Systems Manager', 'mgmt', '', /systems manager|\bssm\b/i),
        N('rc', 6, 44, 74, 36, ['Run\nCommand', 'Run\nCommand'], 'mgmt', '', /run command|rate control|concurrency/i),
        N('pm', 84, 44, 74, 36, ['Patch Mgr +\nbaseline', 'Patch Mgr +\nbaseline'], 'mgmt', '', /patch/i),
        N('sm', 162, 44, 74, 36, ['State\nManager', 'State\nManager'], 'mgmt', '', /state manager/i),
        N('au', 240, 44, 74, 36, ['Automation\nrunbooks', 'Automation\nrunbook'], 'mgmt', '', /automation|runbook/i),
        N('ps', 6, 86, 74, 36, ['Parameter\nStore', 'Parameter\nStore'], 'mgmt', '', /parameter store|getparameters/i),
        N('mw', 84, 86, 74, 36, ['Maintenance\nwindows', 'Maintenance\nwindows'], 'mgmt', '', /maintenance window/i),
        N('cc', 162, 86, 74, 36, ['Change\nCalendar', 'Change\nCalendar'], 'mgmt', '', /change calendar/i),
        N('in', 240, 86, 74, 36, ['Inventory ·\nDistributor', 'Inventory ·\nDistributor'], 'mgmt', '', /inventory|distributor/i),
        N('fl', 6, 134, 308, 28, ['EC2 + on-prem with the SSM Agent · Session Manager, no SSH', 'EC2 + เครื่องในองค์กรที่มี SSM Agent · Session Manager ไม่ต้อง SSH'], 'compute', '', /\bssh\b|agent|session manager/i)],
      edges: [E('ssm', 'rc', '', { dash: true }), E('ssm', 'pm', '', { dash: true }), E('ssm', 'sm', '', { dash: true }), E('ssm', 'au', '', { dash: true })] },

    asgops: { h: 156, cap: ['Scaling policies decide when the group grows or shrinks. Cooldown and warmup stop it flapping; instance refresh rolls out a new launch template.', 'Scaling policy กำหนดว่ากลุ่มจะขยายหรือหดเมื่อไร cooldown และ warmup กันการเพิ่มลดถี่เกินไป ส่วน instance refresh ทยอยเปลี่ยนไปใช้ launch template ใหม่'],
      groups: [],
      nodes: [N('asg', 6, 34, 86, 56, ['Auto Scaling\ngroup', 'Auto Scaling\ngroup'], 'compute', ''),
        N('tt', 120, 4, 194, 24, ['Target tracking: keep CPU near 50%', 'Target tracking: คุม CPU ใกล้ 50%'], 'mgmt', '', /target tracking/i),
        N('sp', 120, 32, 194, 24, ['Step: react to alarm thresholds', 'Step: ตอบสนองตาม alarm'], 'mgmt', '', /step scaling|simple scaling/i),
        N('sc', 120, 60, 194, 24, ['Scheduled: known times', 'Scheduled: ตามเวลาที่รู้ล่วงหน้า'], 'mgmt', '', /scheduled/i),
        N('pr', 120, 88, 194, 24, ['Predictive: ML forecast of cycles', 'Predictive: ML พยากรณ์รอบการใช้งาน'], 'mgmt', '', /predictive/i),
        N('cd', 6, 122, 100, 30, ['Cooldown ·\nwarmup', 'Cooldown ·\nwarmup'], 'plain', '', /cooldown|warm/i),
        N('ir', 110, 122, 100, 30, ['Instance\nrefresh', 'Instance\nrefresh'], 'plain', '', /instance refresh/i),
        N('dd', 214, 122, 100, 30, ['Deregistration\ndelay (ELB)', 'Deregistration\ndelay (ELB)'], 'plain', '', /deregistration|draining/i)],
      edges: [E('tt', 'asg', '', { dash: true }), E('sp', 'asg', '', { dash: true }), E('sc', 'asg', '', { dash: true }), E('pr', 'asg', '', { dash: true })] },

    s3protect: { h: 150, cap: ['Versioning and Object Lock protect objects from deletes and overwrites. A presigned URL shares one object for a limited time; replication needs versioning on both buckets.', 'Versioning และ Object Lock ป้องกันการลบหรือเขียนทับ presigned URL แชร์อ็อบเจกต์เดียวแบบมีเวลาจำกัด ส่วน replication ต้องเปิด versioning ทั้งสอง bucket'],
      groups: [],
      nodes: [N('b', 112, 52, 96, 44, ['S3 bucket\n(private)', 'S3 bucket\n(ส่วนตัว)'], 'storage', ''),
        N('v', 6, 6, 92, 42, ['Versioning\n+ MFA Delete', 'Versioning\n+ MFA Delete'], 'sec', '', /versioning|mfa delete/i),
        N('ol', 6, 102, 92, 42, ['Object Lock\ngovernance ·\ncompliance', 'Object Lock\ngovernance ·\ncompliance'], 'sec', '', /object lock|compliance mode|governance mode/i),
        N('pu', 222, 6, 92, 42, ['Presigned URL\ntime-limited', 'Presigned URL\nมีเวลาจำกัด'], 'net', '', /presigned/i),
        N('rp', 222, 102, 92, 42, ['Replication\nneeds\nversioning', 'Replication\nต้องเปิด\nversioning'], 'storage', '', /replication/i),
        N('mp', 112, 112, 96, 32, ['Multipart\nupload', 'Multipart\nupload'], 'plain', '', /multipart/i)],
      edges: [E('v', 'b', '', { dash: true }), E('ol', 'b', '', { dash: true }), E('b', 'pu'), E('b', 'rp'), E('mp', 'b')] },

    xray: { h: 142, cap: ['X-Ray follows one request across services. Each service adds a segment; the service map shows where it is slow or failing. Sampling keeps the cost down.', 'X-Ray ติดตามคำขอหนึ่งผ่านหลายบริการ แต่ละบริการเพิ่ม segment และ service map แสดงจุดที่ช้าหรือล้มเหลว ส่วน sampling ช่วยลดค่าใช้จ่าย'],
      groups: [],
      nodes: [N('r', 6, 6, 70, 30, ['Request', 'คำขอ'], 'user', ''), N('g', 86, 6, 70, 30, 'API GW', 'net', ''),
        N('l', 166, 6, 70, 30, 'Lambda', 'compute', ''), N('d', 244, 6, 70, 30, 'DynamoDB', 'db', ''),
        N('x', 6, 56, 308, 36, ['X-Ray trace: one segment per service\nservice map shows slow or failing hops', 'X-Ray trace: หนึ่ง segment ต่อบริการ\nservice map แสดงจุดที่ช้าหรือล้มเหลว'], 'mgmt', '', /x-ray|trac/i),
        N('an', 6, 104, 151, 34, ['Annotations: indexed,\nsearchable (customer ID)', 'Annotation: มี index\nค้นหาได้ (customer ID)'], 'plain', '', /annotation/i),
        N('sa', 163, 104, 151, 34, ['Sampling rules: trace\nsome requests, cut cost', 'Sampling rule: trace\nบางคำขอ ลดค่าใช้จ่าย'], 'plain', '', /sampling/i)],
      edges: [E('r', 'g'), E('g', 'l'), E('l', 'd'), E('g', 'x', '', { dash: true }), E('l', 'x', '', { dash: true })] },
  };

  // Which diagram a question gets: the first rule that matches its text plus its right answer.
  const RULES = [
    ['scoping', /scoping matrix|\bscope [1-5]\b/i],
    ['sminfer', /real-time inference|serverless inference|asynchronous inference|batch transform\b/i],
    ['aigov', /audit manager|ai service cards?|model cards?|ai governance|governance framework|compliance requirements|evidence|\b(ml|ai) app\b.*\binspector\b/i],
    // Security for AI apps: only when the text is about AI (Bedrock, SageMaker, models, prompts) and a security control.
    ['aisec', /invocation logging|(bedrock|sagemaker|foundation model|\bai\b|\bml\b|\bllm|prompts?\b|machine learning)[^.]*(privatelink|vpc endpoint|\bkms\b|encrypt|\btls\b|\biam\b|least.privilege|cloudtrail|cloudwatch|secrets manager|network isolation|permissions?)|(privatelink|vpc endpoint|\bkms\b|encrypt|\btls\b|\biam\b|least.privilege|cloudtrail|cloudwatch|secrets manager|network isolation|permissions?)[^.]*(bedrock|sagemaker|foundation model|\bai\b|\bml\b|\bllm|prompts?\b|machine learning)/i],
    ['confusion', /precision|\brecall\b|confusion matrix|\bf1\b|false (positive|negative)s?|true positives?/i],
    ['datasplit', /test set|validation (set|data)|training set|split (the |your )?data|overfit|underfit/i],
    ['mltypes', /unsupervised|supervised learning|reinforcement learning|\bregression\b|classification(?!=)|clustering|\brmse\b/i],
    ['guardrails', /bedrock guardrails?|prompt injection|prompt leak|jailbreak|denied topics?|harmful (content|responses?)|toxic/i],
    ['agents', /bedrock agents?|agents for (amazon )?bedrock|action groups?|multi-step tasks?/i],
    ['evals', /\brouge\b|\bbleu\b|bertscore|llm-as-a-judge|model evaluation|evaluate the quality|compare the quality|answer quality/i],
    ['fminfer', /provisioned throughput|input and output tokens|batch inference|streaming responses?|returns tokens|cost per token/i],
    ['rag', /\brag\b|retrieval-augmented|knowledge bases?|embedding|vector (store|database|search)|\bchunk|hallucinat|grounding|amazon q business/i],
    ['fmcustom', /prompt engineering|zero-shot|few-shot|chain-of-thought|fine-tun|pre-train|distillation|system prompt|prompt template|valid json/i],
    ['llm', /(model|prompt|text|llm|language)[^.?]*\btokens?\b|\btokens?\b[^.?]*(model|prompt|text|llm|language)|max(imum)? tokens|temperature|top-p|nucleus|context window|stop sequence|nondetermin/i],
    ['respai', /responsible ai|fairness|\bbias(ed)?\b|explainab|transparency|robustness|controllab|veracity|augmented ai|\ba2i\b|low-confidence/i],
    ['aistack', /deep learning|neural networks?|generative ai|large language model|large ___ models|transformer|self-attention|diffusion|multimodal|foundation models?/i],
    ['wellarch', /well-architected|\bpillars?\b/i],
    ['sevenrs', /migration strateg|\b7 rs\b|rehost|replatform|refactor|repurchase|relocate|lift.and.shift/i],
    ['svcmodels', /\b(iaas|paas)\b|(software|platform|infrastructure) as a service|cloud service model|deployment model|most control over the operating system/i],
    ['support', /support plans?|technical account manager|\btam\b|enterprise on-ramp|concierge/i],
    ['costtools', /pricing calculator|cost explorer|cost and usage report|aws budgets|budgets?\b[^.?]*(alert|threshold)|cost anomaly|trusted advisor|compute optimizer|cost allocation tags?|costs? (and|or) usage exceed/i],
    ['aiservices', /rekognition|textract|comprehend|transcribe|polly|amazon lex|kendra|amazon translate|personalize/i],
    ['mllife', /before training|sagemaker|ground truth|hyperparameter|overfit|underfit|data drift|model monitor|feature store|training data|labeled/i],
    ['cognito', /cognito|user pools?|identity pools?|\bjwt\b|id tokens?/i],
    ['kms', /\bkms\b|envelope encryption|data key|customer managed key/i],
    ['role', /iam role|assumerole|assume (a |the |an )?role|\bsts\b|instance profile|temporary credentials|identity pool/i],
    ['orgs', /organizations|\bscps?\b|service control polic|control tower|consolidated billing|organizational unit/i],
    ['shared', /shared responsibility|who is responsible|aws is responsible|customer is responsible/i],
    ['sgnacl', /security groups?|network acls?|\bnacls?\b/i],
    ['endpoint', /vpc endpoint|gateway endpoint|interface endpoint|privatelink/i],
    ['vpc', /nat gateway|internet gateway|public subnet|private subnet|route table|egress-only/i],
    ['hybrid', /direct connect|site-to-site vpn|\bvpn\b/i],
    ['tgw', /transit gateway|vpc peering/i],
    ['cdn', /cloudfront|edge locations?/i],
    ['route53', /route 53|routing polic|failover routing|latency-based|weighted routing|geolocation routing/i],
    ['dr', /disaster recovery|pilot light|warm standby|backup and restore|\brto\b|\brpo\b|active\/active|multi-site/i],
    ['rds', /multi-az|read replicas?|standby|aurora replica/i],
    ['cache', /elasticache|\bdax\b|\bcach(e|ing)\b|redis|memcached/i],
    ['sqs', /\bsqs\b|dead-letter|message queue|decoupl|visibility timeout/i],
    ['fanout', /\bsns\b|fan-?out/i],
    ['kinesis', /kinesis|firehose|\bshards?\b|clickstream/i],
    ['pricing', /spot instances?|spot-based|reserved instances?|savings plans?|on-demand|dedicated hosts?/i],
    ['cicd', /codepipeline|codebuild|codedeploy|blue\/green|canary|deployment (strategy|policy|polic)|elastic beanstalk/i],
    ['monitor', /cloudwatch|cloudtrail|aws config|\balarms?\b/i],
    ['event', /eventbridge|\blambda\b|event-driven|event notification|step functions/i],
    ['datalake', /data lake|\bglue\b|athena|lake formation|redshift|\bemr\b|data catalog|crawler|parquet/i],
    ['s3classes', /glacier|intelligent-tiering|standard-ia|one zone-ia|storage class|lifecycle|deep archive/i],
    ['storage3', /\bebs\b|\befs\b|\bfsx\b|instance store|block storage|object storage|file system/i],
    ['haweb', /auto scaling|load balanc|\balb\b|\bnlb\b|health checks?/i],
    ['secmap', /\bwaf\b|\bshield\b|ddos|guardduty|\binspector\b|macie|amazon detective|security hub|secrets manager|certificate manager|\bacm\b|identity center|single sign-on|cognito|aws artifact|compliance reports?|sql injection|vulnerabilit/i],
    ['dbpick', /neptune|documentdb|mongodb|timestream|keyspaces|cassandra|graph database|time-series|key-value|nosql|relational database|which database|database service|purpose-built database/i],
    ['containers', /\becs\b|\beks\b|fargate|\becr\b|containers?\b|kubernetes|docker/i],
    ['scaling', /scal(e|ing) (up|out|in|down)\b|scaling ___|vertical(ly)? scal|horizontal(ly)? scal|elasticity|stop guessing capacity|fault tolerance|___ tolerance/i],
    // ITIL 4 rules: the third item limits them to the ITIL course (see diagramFor).
    // Specific, one-idea diagrams first; the broader ITIL diagrams below catch the rest.
    ['itil_svs', /service value system|\bsvs\b|opportunity and demand/i, 'itil'],
    ['itil_svc', /value chain activit|activities does the service value chain|service value chain activities|what is a value stream/i, 'itil'],
    ['itil_terms', /what is (an?|a) (event|incident|problem|known error|change|configuration item|it asset)\b|called a configuration item|this notification/i, 'itil'],
    ['itil_sla', /service level agreement|\bslas?\b|watermelon|customers really feel/i, 'itil'],
    ['itil_iter', /progress iteratively|feedback|iteration|small pieces/i, 'itil'],
    ['itil_reldep', /release|deployment/i, 'itil'],
    ['itil_prio', /prioriti[sz]|swarming|simple incidents|resolved in times|impact and urgency/i, 'itil'],
    ['itil_ipc', /restores it by|the incident was resolved/i, 'itil'],
    ['itil_pm', /problem management|workaround|known error|problem control|error control|problem identification/i, 'itil'],
    ['itil_sd', /service desk|service requests?|channels?/i, 'itil'],
    ['itil_auto', /optimi[sz]e and automate|automat/i, 'itil'],
    ['itil_start', /start where you are|how the current one works|current state be assessed/i, 'itil'],
    ['itil_offer', /service offering|goods|access to resources|service action|what is a product/i, 'itil'],
    ['itil_roles', /consumer role|sponsor|same person|stakeholders in value/i, 'itil'],
    ['itil_rel', /service relationship|value is created|what is a service\b|what is service management|co-creat/i, 'itil'],
    ['itil_outcome', /outcome|output|monthly sales report|no longer pays|risk imposed|cost imposed/i, 'itil'],
    ['itil_gp', /guiding principles?|focus on value|start where you are|progress iteratively|collaborate and promote|holistically|keep it simple|optimi[sz]e and automate/i, 'itil'],
    ['itil_ci', /continual improvement|what is the vision|where are we now|did we get there|momentum|\(cir\)/i, 'itil'],
    ['itil_chg', /what is a change|standard change|normal change|emergency change|change authority|change schedule|type of change/i, 'itil'],
    ['itil_4d', /dimensions?\b|pestle|organizations and people|information and technology|partners and suppliers|value streams and processes|outsource/i, 'itil'],
    ['itil_svs', /service value (system|chain)|value chain|\bsvs\b|opportunity and demand|governance|value stream/i, 'itil'],
    ['itil_ipc', /incident|problem|known error|workaround|swarming|service request|service desk/i, 'itil'],
    ['itil_prac', /practice|service level|\bslas?\b|configuration item|it asset|\bevent\b|release|deployment/i, 'itil'],
    ['itil_value', /utility|warranty|outcome|output|\bcosts?\b|\brisks?\b|value|co-creat|customer|user|sponsor|service offering|goods|access to resources/i, 'itil'],
    ['global', /availability zones?|local zones?|global infrastructure|regions? around the world|choosing an aws region/i],
    ['ddbkeys', /global secondary|local secondary|\bgsi\b|\blsi\b|partition key|sort key|\b(rcu|wcu)s?\b|capacity units|projection expression|lastevaluatedkey|strongly consistent|dynamodb (query|scan)|which dynamodb operation reads/i],
    ['ddbwrite', /condition(al)? (expression|write)|optimistic lock|transactwriteitems|time to live|\bttl\b|lost updates/i],
    ['apigw', /api gateway|usage plans?|api keys?|\bcors\b|mapping templates?|stage variables?|sigv4|signature version 4|throttl|exponential backoff/i],
    ['cfn', /cloudformation|stacksets?|change sets?|\bsam\b|serverless-2016|\bcdk\b|cloud development kit|deletionpolicy|creationpolicy|cfn-(init|signal|hup)|fn::|drift detection|stack polic|termination protection|resource import/i],
    ['ssm', /systems manager|\bssm\b|parameter store|getparameters|run command|patch manager|patch baseline|maintenance windows?|state manager|runbooks?|change calendar|session manager|distributor/i],
    ['asgops', /target tracking|step scaling|simple scaling|scheduled scaling|predictive scaling|cooldown|warm-?up|instance refresh|deregistration delay|connection draining/i],
    ['s3protect', /presigned|multipart|object lock|versioning|mfa delete|cross-region replication|same-region replication|s3 replication/i],
    ['xray', /x-ray|distributed tracing|annotations|sampling rules?/i],
  ];
  // AIP-C01 has its own short list: its long scenarios name many services in passing, so the general
  // rules above would often pick a diagram that isn't about the question. No match = no diagram.
  const AIP_RULES = [
    [null, /semantic cache|macie|glue data catalog|structured data store|x-ray/i],
    ['guardrails', /guardrails? polic|contextual grounding|automated reasoning checks|prompt injection|guardrails enforcement|jailbreak/i],
    ['aisec', /guardrailidentifier|interface vpc endpoint|model invocation logging/i],
    ['fminfer', /provisioned throughput|bedrock batch inference/i],
    ['sminfer', /asynchronous inference/i],
    ['aigov', /model cards/i],
    ['orgs', /\bscp\b/i],
    ['datalake', /lake formation/i],
    ['costtools', /cost anomaly detection/i],
    ['cognito', /amazon cognito/i],
    ['sqs', /\bsqs\b/i],
    ['event', /sends an event to eventbridge/i],
    ['apigw', /websocket api|model in api gateway/i],
    ['monitor', /logs insights/i],
    ['llm', /low temperature/i],
    ['evals', /llm as a judge/i],
    ['rag', /knowledge bases?|embeddings?\b|chunk|\brag\b|vector store|hybrid search/i],
  ];
  // Rules marked 'itil' apply only to the ITIL course; the others only to the AWS courses.
  window.diagramFor = (text, course) => {
    if (course === 'aip') return (AIP_RULES.find(([, re]) => re.test(text)) || [null])[0];
    const want = course === 'itil' ? 'itil' : undefined;
    for (const [id, re, only] of RULES) if (only === want && re.test(text)) return id;
    return null;
  };

  // ---- rendering ----
  const L = (t, th) => Array.isArray(t) ? (th ? t[1] : t[0]) : t;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const centre = n => [n.x + n.w / 2, n.y + n.h / 2];
  // Where the line from a's centre towards b's centre leaves a's box.
  function edgePoint(n, tx, ty) {
    const [cx, cy] = centre(n), dx = tx - cx, dy = ty - cy;
    if (!dx && !dy) return [cx, cy];
    const s = Math.min(dx ? (n.w / 2 + 2) / Math.abs(dx) : Infinity, dy ? (n.h / 2 + 2) / Math.abs(dy) : Infinity);
    return [cx + dx * s, cy + dy * s];
  }
  function textLines(lines, x, y, h, size, anchor, cls) {
    const lh = size * 1.25, top = y + h / 2 - (lines.length - 1) * lh / 2 + size * 0.35;
    return lines.map((l, i) => `<text x="${x}" y="${(top + i * lh).toFixed(1)}" font-size="${size}" text-anchor="${anchor}" class="${cls}">${esc(l)}</text>`).join('');
  }
  let drawn = 0;
  window.renderDiagram = (id, opts = {}) => {
    const d = D[id]; if (!d) return '';
    const th = opts.lang === 'th', hl = String(opts.answer || '');
    // Label quiz: `blank` shows one box as "?", `focus` highlights one box; both replace the answer highlight.
    const pinned = opts.blank || opts.focus;
    const hit = m => !pinned && !!(m && hl && m.test(hl));
    const nodes = Object.fromEntries(d.nodes.map(n => [n.id, n]));
    // Arrowhead ids must be unique per drawing: a url(#id) pointing into a hidden diagram draws nothing.
    const uid = 'dg-a' + (++drawn);
    let out = '';
    for (const g of d.groups) {
      out += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" class="dg-group ${g.s === 'solid' ? 'solid' : ''} ${hit(g.m) ? 'dg-hl' : ''}"/>`
        + `<text x="${g.x + 8}" y="${g.y + 13}" font-size="9" class="dg-glabel">${esc(L(g.t, th))}</text>`;
    }
    for (const l of d.lines || []) {
      out += `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" class="dg-edge" marker-end="url(#${uid})"/>`
        + `<text x="${(l.x1 + l.x2) / 2}" y="${l.y1 + 16}" font-size="9" text-anchor="middle" class="dg-elabel">${esc(L(l.t, th))}</text>`;
    }
    for (const e of d.edges) {
      const a = nodes[e.a], b = nodes[e.b]; if (!a || !b) continue;
      const [bx, by] = centre(b), [ax, ay] = centre(a);
      const [x1, y1] = edgePoint(a, bx, by), [x2, y2] = edgePoint(b, ax, ay);
      out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="dg-edge ${e.o.dash ? 'dash' : ''}"`
        + (e.o.none ? '' : ` marker-end="url(#${uid})"`) + (e.o.both ? ` marker-start="url(#${uid}s)"` : '') + '/>';
      const [lx, ly] = e.o.at || [(x1 + x2) / 2, (y1 + y2) / 2 - 3];
      if (e.t) out += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="8.5" text-anchor="middle" class="dg-elabel">${esc(L(e.t, th))}</text>`;
    }
    for (const n of d.nodes) {
      const blank = n.id === opts.blank;
      const lines = blank ? ['?'] : String(L(n.t, th)).split('\n');
      // Rough text width (about 5.5px a character at this size): skip the icon when it would push the text out of the box.
      const roomy = Math.max(...lines.map(l => l.length)) * 5.5 + 28 <= n.w;
      const icon = n.i && roomy && window.ICON ?window.ICON(n.i).replace('<svg ', `<svg x="${n.x + 7}" y="${n.y + n.h / 2 - 7}" `).replace('width="1em" height="1em"', 'width="14" height="14"') : '';
      const tx = icon ? n.x + 25 : n.x + n.w / 2;
      out += `<g class="dg-node dg-${n.c} ${blank ? 'dg-blank' : hit(n.m) || n.id === opts.focus ? 'dg-hl' : ''}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="7" class="dg-box"/>`
        + `<rect x="${n.x}" y="${n.y + 4}" width="3" height="${n.h - 8}" rx="1.5" class="dg-bar"/>${icon}`
        + textLines(lines, tx, n.y, n.h, n.h < 26 ? 9 : 9.5, icon ? 'start' : 'middle', 'dg-text') + '</g>';
    }
    const defs = `<defs><marker id="${uid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="dg-head"/></marker>`
      + `<marker id="${uid}s" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M10,0 L0,5 L10,10 z" class="dg-head"/></marker></defs>`;
    return `<figure class="diagram"><svg viewBox="0 0 ${W} ${d.h}" role="img" aria-label="${esc(L(d.cap, th))}">${defs}${out}</svg>`
      + (opts.nocap ? '' : `<figcaption>${esc(L(d.cap, th))}</figcaption>`) + '</figure>';
  };
  window.DIAGRAM_IDS = Object.keys(D);
  // Boxes a label quiz can blank out: one-of-a-kind labels, short enough to be an answer option.
  window.diagramLabels = (id, lang) => {
    const d = D[id]; if (!d) return [];
    const all = d.nodes.map(n => ({ id: n.id, c: n.c, text: String(L(n.t, lang === 'th')).replace(/\s*\n\s*/g, ' ').trim() }));
    const count = {}; all.forEach(n => { const k = n.text.toLowerCase(); count[k] = (count[k] || 0) + 1; });
    return all.filter(n => count[n.text.toLowerCase()] === 1 && n.text.length >= 2 && n.text.length <= 48);
  };
  window.diagramCaption = id => { const c = D[id] && D[id].cap; return Array.isArray(c) ? c : [c || '', c || '']; };
  // Names for the Diagrams page in Practice.
  const TITLES = {
    global: ['Regions, AZs and edge locations', 'Region, AZ และ edge location'], shared: ['Shared responsibility', 'ความรับผิดชอบร่วมกัน'],
    vpc: ['VPC, subnets and NAT', 'VPC, subnet และ NAT'], sgnacl: ['Security groups vs network ACLs', 'Security group กับ network ACL'],
    endpoint: ['VPC endpoints', 'VPC endpoint'], hybrid: ['Direct Connect vs VPN', 'Direct Connect กับ VPN'],
    tgw: ['Transit Gateway', 'Transit Gateway'], cdn: ['CloudFront', 'CloudFront'], route53: ['Route 53 routing', 'การ route ของ Route 53'],
    haweb: ['Highly available web app', 'เว็บแอปที่พร้อมใช้งานสูง'], rds: ['Multi-AZ vs read replicas', 'Multi-AZ กับ read replica'],
    cache: ['Caching', 'การแคช'], sqs: ['SQS queues', 'คิว SQS'], fanout: ['SNS fan-out', 'SNS fan-out'], event: ['Event-driven, serverless', 'Event-driven และ serverless'],
    storage3: ['Block, file and object storage', 'Block, file และ object storage'], s3classes: ['S3 storage classes', 'S3 storage class'],
    dr: ['Disaster recovery strategies', 'กลยุทธ์กู้คืนระบบ'], role: ['IAM roles', 'IAM role'], kms: ['KMS envelope encryption', 'Envelope encryption ด้วย KMS'],
    kinesis: ['Kinesis streaming', 'Streaming ด้วย Kinesis'], datalake: ['Data lake and analytics', 'Data lake และการวิเคราะห์'],
    rag: ['RAG', 'RAG'], mllife: ['ML lifecycle', 'วงจรชีวิต ML'], aiservices: ['AI services', 'บริการ AI'], pricing: ['EC2 pricing options', 'ตัวเลือกราคา EC2'],
    cicd: ['CI/CD pipeline', 'CI/CD pipeline'], monitor: ['CloudWatch, CloudTrail, Config', 'CloudWatch, CloudTrail, Config'], orgs: ['AWS Organizations', 'AWS Organizations'],
    mltypes: ['Types of machine learning', 'ประเภทของ machine learning'], confusion: ['Precision and recall', 'Precision และ recall'],
    datasplit: ['Training, validation, test', 'Training, validation, test'], llm: ['Tokens and model settings', 'Token และการตั้งค่าโมเดล'],
    fmcustom: ['Customising a model', 'การปรับแต่งโมเดล'], agents: ['Bedrock Agents', 'Bedrock Agents'], guardrails: ['Bedrock Guardrails', 'Bedrock Guardrails'],
    respai: ['Responsible AI', 'AI ที่มีความรับผิดชอบ'], fminfer: ['Bedrock inference options', 'ตัวเลือกการเรียกใช้ Bedrock'], evals: ['Evaluating models', 'การประเมินโมเดล'],
    aistack: ['AI, ML and generative AI', 'AI, ML และ generative AI'], wellarch: ['Well-Architected pillars', 'เสาหลัก Well-Architected'],
    sevenrs: ['The 7 Rs of migration', '7R ของการย้ายระบบ'], svcmodels: ['IaaS, PaaS, SaaS', 'IaaS, PaaS, SaaS'], scaling: ['Scale up vs scale out', 'Scale up กับ scale out'],
    support: ['Support plans', 'แผน Support'], costtools: ['Cost tools', 'เครื่องมือค่าใช้จ่าย'], secmap: ['Security services', 'บริการด้านความปลอดภัย'],
    dbpick: ['Choosing a database', 'การเลือกฐานข้อมูล'], containers: ['Containers', 'Container'],
    aisec: ['Securing an AI app', 'การรักษาความปลอดภัยแอป AI'], scoping: ['Security Scoping Matrix', 'Security Scoping Matrix'],
    aigov: ['AI governance tools', 'เครื่องมือ governance สำหรับ AI'], sminfer: ['SageMaker inference options', 'ตัวเลือก inference ของ SageMaker'],
    itil_value: ['Utility, warranty and value', 'Utility, warranty และคุณค่า'], itil_gp: ['The 7 guiding principles', 'หลักการชี้นำ 7 ข้อ'],
    itil_4d: ['The four dimensions', '4 มิติของการจัดการบริการ'], itil_svs: ['Service value system', 'Service value system'],
    itil_prac: ['The 15 practices', 'Practice 15 ตัว'], itil_ipc: ['Incident, problem, change', 'Incident, problem, change'],
    itil_chg: ['Types of change', 'ประเภทของการเปลี่ยนแปลง'], itil_ci: ['Continual improvement model', 'โมเดล continual improvement'],
    itil_roles: ['Consumer roles', 'บทบาทของผู้ใช้บริการ'], itil_offer: ['Service offerings', 'Service offering'], itil_outcome: ['Outputs, outcomes, costs, risks', 'Output, outcome, ค่าใช้จ่าย, ความเสี่ยง'],
    itil_rel: ['Service relationships', 'Service relationship'], itil_iter: ['Progress iteratively', 'Progress iteratively'], itil_auto: ['Optimize, then automate', 'Optimize แล้วค่อย automate'],
    itil_start: ['Start where you are', 'Start where you are'], itil_svc: ['Value chain activities', 'กิจกรรมใน value chain'], itil_terms: ['Key ITIL terms', 'คำศัพท์สำคัญของ ITIL'],
    itil_reldep: ['Deployment vs release', 'Deployment กับ release'], itil_prio: ['Incident priority', 'ลำดับความสำคัญของ incident'], itil_pm: ['Problem management', 'Problem management'],
    itil_sd: ['Service desk', 'Service desk'],
    ddbkeys: ['DynamoDB keys and indexes', 'Key และ index ของ DynamoDB'], ddbwrite: ['DynamoDB safe writes', 'การเขียน DynamoDB อย่างปลอดภัย'],
    apigw: ['API Gateway', 'API Gateway'], cognito: ['Cognito user and identity pools', 'Cognito user pool และ identity pool'],
    cfn: ['CloudFormation stacks', 'Stack ของ CloudFormation'], ssm: ['Systems Manager', 'Systems Manager'],
    asgops: ['Scaling policies', 'Scaling policy'], s3protect: ['Protecting and sharing S3 data', 'การปกป้องและแชร์ข้อมูล S3'], xray: ['X-Ray tracing', 'การ trace ด้วย X-Ray'], itil_sla: ['SLAs and the watermelon effect', 'SLA และ watermelon effect'],
  };
  window.diagramTitle = (id, lang) => { const t = TITLES[id]; return t ? (lang === 'th' ? t[1] : t[0]) : id; };
})();
