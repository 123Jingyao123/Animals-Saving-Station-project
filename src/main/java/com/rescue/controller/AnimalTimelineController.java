package com.rescue.controller;

import com.rescue.common.Api;
import com.rescue.service.AnimalTimeline;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class AnimalTimelineController {
    private final AnimalTimeline timeline;

    public AnimalTimelineController(AnimalTimeline timeline) {
        this.timeline = timeline;
    }

    @GetMapping("/api/admin/animals/{id}/timeline")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('animal:internal:read') and hasAuthority('animal:archive:manage') "
            + "and hasAuthority('adoption:case:read') and hasAuthority('adoption:home-visit:assign') "
            + "and hasAuthority('adoption:relation:manage') and hasAuthority('adoption:followup:manage')")
    public Api<?> history(@PathVariable long id, @RequestParam(defaultValue="all") String kind,
                          @RequestParam(defaultValue="1") int page) {
        return Api.ok(timeline.load(id, kind, page));
    }
}
