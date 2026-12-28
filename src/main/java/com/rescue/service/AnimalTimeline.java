package com.rescue.service;

import com.rescue.common.Problem;
import java.util.List;
import java.util.Map;
import java.util.Set;
import javax.sql.DataSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class AnimalTimeline {
    private static final int PAGE_SIZE = 20;
    private static final Set<String> FILTERS = Set.of("all", "life", "health", "adoption", "follow");
    private final JdbcClient db;

    public AnimalTimeline(DataSource source) {
        db = JdbcClient.create(source);
    }

    public record Page(List<Map<String,Object>> items, boolean hasMore) {}

    public Page load(long id, String kind, int page) {
        if (id < 1 || page < 1 || !FILTERS.contains(kind)) throw Problem.invalid("动物编号、分类或页码无效");
        var rows = db.sql(HISTORY).param("animal", id).param("kind", kind)
                .param("limit", PAGE_SIZE + 1).param("offset", (page - 1L) * PAGE_SIZE)
                .query(V2Rows.MAP).list();
        if (rows.isEmpty() && db.sql("SELECT id FROM ani_animal WHERE id=:id")
                .param("id",id).query(Long.class).optional().isEmpty()) throw Problem.missing("动物档案不存在");
        return new Page(rows.stream().limit(PAGE_SIZE).toList(), rows.size() > PAGE_SIZE);
    }

    // 只读取当前动物。保留已结束的领养关系，未执行的任务按创建时间排列，计划日期另列。
    private static final String HISTORY = """
        SELECT * FROM (
            SELECT rescue_time AS event_at, 'life' AS kind, 'rescue' AS source_type, id AS source_id,
                   '救助入站' AS title, CONCAT_WS(' · ',rescue_location,health_description) AS detail,
                   NULL AS application_id
              FROM ani_animal WHERE id=:animal
            UNION ALL
            SELECT changed_at,'life','status',id,
                   CONCAT(IFNULL(ELT(previous_status+1,'救助救治中','待领养','已领养','离世'),'建档'),
                          ' → ',ELT(new_status+1,'救助救治中','待领养','已领养','离世')),change_reason,NULL
              FROM ani_status_log WHERE animal_id=:animal
            UNION ALL
            SELECT care_time,'health','care',id,IF(is_abnormal=1,'日常养护 · 异常','日常养护'),
                   CONCAT_WS(' · ',care_content,feeding_status,mental_status,health_observation,abnormal_description),NULL
              FROM ani_daily_care WHERE animal_id=:animal
            UNION ALL
            SELECT medical_time,'health','medical',id,CONCAT('医疗 · ',medical_title),
                   CONCAT_WS(' · ',medical_description,treatment_result,CONCAT('下次到期 ',next_due_date)),NULL
              FROM ani_medical WHERE animal_id=:animal AND status=1
            UNION ALL
            SELECT created_at,'adoption','application',id,'提交领养申请',application_no,id
              FROM adp_application WHERE animal_id=:animal
            UNION ALL
            SELECT finished_at,'adoption','closed',id,ELT(status-4,'申请驳回','申请撤回','申请终止'),
                   CONCAT_WS(' · ',application_no,finish_reason),id
              FROM adp_application WHERE animal_id=:animal AND status IN (5,6,7)
            UNION ALL
            SELECT v.reviewed_at,'adoption','review',v.id,
                   CONCAT(ELT(v.review_stage,'资质初审','家访复核','协议登记'),IF(v.review_result=1,'通过','驳回')),
                   CONCAT_WS(' · ',a.application_no,v.review_comment),a.id
              FROM adp_review v JOIN adp_application a ON a.id=v.application_id WHERE a.animal_id=:animal
            UNION ALL
            SELECT COALESCE(v.visit_at,v.created_at),'adoption','home',v.id,
                   CONCAT('家访 · ',ELT(v.status+1,'待分配','待执行','待审核','审核通过','已驳回','已取消')),
                   CONCAT_WS(' · ',a.application_no,CONCAT('计划 ',DATE(v.scheduled_at)),v.visit_content,v.environment_evaluation),a.id
              FROM adp_home_visit v JOIN adp_application a ON a.id=v.application_id WHERE a.animal_id=:animal
            UNION ALL
            SELECT r.adopted_at,'adoption','relation',r.id,'正式领养',
                   CONCAT_WS(' · ',CONCAT('领养人 ',LEFT(a.real_name,1),'**'),r.relation_no,CONCAT('协议 ',r.agreement_no),r.agreement_date),a.id
              FROM adp_relation r JOIN adp_application a ON a.id=r.application_id WHERE r.animal_id=:animal
            UNION ALL
            SELECT ended_at,'adoption','ended',id,IF(status=2,'退养','领养关系因离世终止'),
                   CONCAT_WS(' · ',relation_no,end_reason),application_id
              FROM adp_relation WHERE animal_id=:animal AND ended_at IS NOT NULL
            UNION ALL
            SELECT COALESCE(f.actual_date,f.created_at),'follow','follow',f.id,
                   CONCAT('回访 · ',ELT(f.status+1,'待分配','待执行','待审核','审核通过','已驳回','已取消'),
                          IF(f.is_abnormal=1,' · 异常','')),
                   CONCAT_WS(' · ',r.relation_no,CONCAT('计划 ',f.planned_date),CONCAT('实际 ',f.actual_date),
                             f.animal_condition,f.followup_content,f.abnormal_description,f.review_comment),NULL
              FROM adp_followup f JOIN adp_relation r ON r.id=f.relation_id WHERE r.animal_id=:animal
        ) events
        WHERE (:kind='all' OR kind=:kind)
        ORDER BY event_at DESC, source_type DESC, source_id DESC
        LIMIT :limit OFFSET :offset
        """;
}
