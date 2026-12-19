<?php

namespace App\Services;

/**
 * First-pass keyword triage of an urgent request message (EN / FR / AR).
 * It only orders the staff queue; staff always review and can change the priority.
 */
class UrgencyTriage
{
    private const HIGH = [
        'chest pain', 'heart attack', 'not breathing', "can't breathe", 'cannot breathe', 'unconscious', 'stroke',
        'seizure', 'severe bleeding', 'bleeding heavily', 'broken', 'fracture', 'accident', 'overdose', 'suicid',
        'choking', 'severe burn', 'burned', 'burnt', 'poison', 'paralys', 'cardiac arrest', 'collapsed', 'ambulance',
        'douleur thoracique', 'crise cardiaque', 'inconscient', 'avc', 'convulsion', 'hémorragie', 'cassé',
        'fracture', 'accident', 'étouff', 'brûlure', 'empoisonn', 'ne respire',
        'ألم في الصدر', 'نوبة قلبية', 'فاقد الوعي', 'جلطة', 'نزيف', 'كسر', 'حادث', 'اختناق', 'حروق', 'تسمم', 'إسعاف',
    ];

    private const MEDIUM = [
        'severe', 'abdominal', 'vomit', 'dizz', 'faint', 'asthma', 'allergic', 'swelling', 'infection',
        'pregnan', 'migraine', 'dehydrat', 'pain',
        'sévère', 'abdomin', 'vomiss', 'vertige', 'évanoui', 'asthme', 'allergi', 'enceinte', 'douleur',
        'ألم', 'قيء', 'دوار', 'ربو', 'حساسية', 'حامل', 'إغماء',
    ];

    public function classify(string $message): string
    {
        $text = mb_strtolower($message);

        foreach (self::HIGH as $keyword) {
            if (str_contains($text, $keyword)) {
                return 'High';
            }
        }
        foreach (self::MEDIUM as $keyword) {
            if (str_contains($text, $keyword)) {
                return 'Medium';
            }
        }

        return 'Low';
    }
}
