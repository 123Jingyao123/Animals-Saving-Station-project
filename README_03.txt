提交人：____________________    学号：____________________

项目：城市社区流浪动物救助站一体化管理信息系统
来源：JunzhengShan/demo，main 分支快照 7224ae73ac3604047fe01b7991db7ead62a2c8b8
用途：按模块提交代码、已有设计和测试材料。本说明中的分工是基于源码内容整理的建议，提交前请与各成员实际工作核对。

三份划分：
第 1 份：账号权限与志愿者管理
第 2 份：动物救助档案与领养管理
第 3 份：物资库存与系统集成（包括数据库、部署和联调）

使用与依赖：
- project/ 内保留原仓库相对路径，原项目文件内容没有修改；每个原文件仅放在一份中。
- 三份是可分别提交的模块材料，依赖同一个系统底座，并非三个各自能单独运行的项目。
- 如需还原完整项目，将三个压缩包解压到同一目录，合并其中的 project/ 文件夹；再阅读 project/README.md，配置 JDK、Maven 和 MySQL。
- 原项目文档可能引用其他分包中的材料，合并三份后原有相对链接才能完整对应。
- 之前的 98 项测试结果来自合并前的完整项目，不表示这些分包单独运行通过。

本份：第 3 份 · 物资库存与系统集成

负责内容：
1. 物资档案、入库、出库、库存批次、过期处置和库存流水。
2. 工作台待办、跨模块集成、统一界面样式和首页图片资源。
3. 数据库基础表与种子、整体数据字典、E-R 图及库存迁移脚本。
4. Maven 项目配置、运行配置、演示及数据库初始化工具、集成测试和整体交付资料。

主要测试文件：
src/test/java/com/rescue/D6InventoryIntegrationTest.java
src/test/java/com/rescue/D7WorkbenchIntegrationTest.java
src/test/java/com/rescue/service/InventoryQuantityTest.java

与其他份的依赖：
认证授权与志愿者服务位于第 1 份；动物、领养业务位于第 2 份。数据库基础脚本归本份，各业务迁移脚本分属对应份。

以下是本份收录的原仓库文件（共 65 个）：
  .gitignore
  README.md
  config/application-dev.example.yml
  config/demo-defaults.json
  docs/design/D1-A待确认问题.md
  docs/design/D6 API接口清单.md
  docs/design/D6出入库流程、批次规则与事务.md
  docs/design/D7前端视觉与交互规范.md
  docs/design/城市社区流浪动物救助站_第一轮需求与系统设计说明书_V1.0.docx
  docs/design/实施基线清单.sha256
  docs/design/数据库E-R图.md
  docs/design/数据库E-R图.svg
  docs/design/数据库E-R图_D6.svg
  docs/design/数据库事务与权限边界.md
  docs/design/数据库授权与执行说明.md
  docs/design/数据库数据字典.md
  docs/design/需求—功能—测试追踪矩阵.md
  docs/design/需求—数据表追踪矩阵.md
  docs/evidence/D8-A全面审查与预验收报告.md
  docs/evidence/D8-A已知问题与D8-B事项.md
  docs/iteration/D6数据库迁移与变更记录.md
  docs/iteration/D6第一轮迭代与开发日志.md
  docs/iteration/D7第一轮迭代与开发日志.md
  docs/iteration/当前开发进度.md
  docs/iteration/数据库设计变更日志.md
  docs/iteration/需求版本变更日志.md
  docs/requirements/城市社区流浪动物救助站_第一轮需求与系统设计说明书_综合完善版.docx
  docs/requirements/城市社区流浪动物救助站一体化管理信息系统 甲方需求规格说明书(1).docx
  docs/requirements/甲方待确认事项.md
  docs/集成测试说明.md
  maven-3.9.9.zip
  pom.xml
  sql/00_database_setup.sql
  sql/01_schema.sql
  sql/02_initial_data.sql
  sql/03_demo_data.sql
  sql/04_validation.sql
  sql/05_cleanup_demo_data.sql
  sql/migrations/V006__d6_stock_document_resubmission.sql
  src/main/java/com/rescue/AnimalRescueApplication.java
  src/main/java/com/rescue/config/InventoryConfig.java
  src/main/java/com/rescue/controller/InventoryController.java
  src/main/java/com/rescue/controller/WorkbenchController.java
  src/main/java/com/rescue/dto/InventoryRequests.java
  src/main/java/com/rescue/entity/InventoryRows.java
  src/main/java/com/rescue/mapper/InventoryMapper.java
  src/main/java/com/rescue/service/InventoryService.java
  src/main/java/com/rescue/service/WorkbenchService.java
  src/main/java/com/rescue/vo/InventoryViews.java
  src/main/resources/application.yml
  src/main/resources/mapper/InventoryMapper.xml
  src/main/resources/static/assets/inventory.js
  src/main/resources/static/assets/rescue-hero.png
  src/main/resources/static/assets/site.css
  src/main/resources/static/assets/workbench.js
  src/main/resources/static/inventory.html
  src/test/java/com/rescue/D6InventoryIntegrationTest.java
  src/test/java/com/rescue/D7WorkbenchIntegrationTest.java
  src/test/java/com/rescue/service/InventoryQuantityTest.java
  tools/Run-Integration.ps1
  tools/demo/PackageDatabase.java
  tools/demo/PackageSeed.java
  tools/demo/integration-triggers.sql
  tools/demo/launch.ps1
  tools/prepare.py
