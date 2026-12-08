CREATE TABLE daily_visitors (
    id VARCHAR(191) NOT NULL,
    visitor_id VARCHAR(36) NOT NULL,
    visit_date DATE NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY daily_visitors_visitor_id_visit_date_key (visitor_id, visit_date),
    KEY daily_visitors_visit_date_idx (visit_date)
);
