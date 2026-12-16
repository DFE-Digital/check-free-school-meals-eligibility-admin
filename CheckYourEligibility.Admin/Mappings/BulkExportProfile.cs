using AutoMapper;
using CheckYourEligibility.Admin.Boundary.Responses;
using CheckYourEligibility.Admin.Models;
using CheckYourEligibility.Admin.Domain.Enums;
using System.Diagnostics.CodeAnalysis;


namespace CheckYourEligibility.Admin.Mappings
{
    [ExcludeFromCodeCoverage]
    public class BulkExportProfile : Profile
    {
        public BulkExportProfile()
        {
            CreateMap<CheckEligibilityItem, BulkExportBase>()
                .ForMember(d => d.Reference,
                    opt => opt.MapFrom(s => s.Reference == null ? null : s.Reference.Trim()))
                .ForMember(d => d.Outcome,
                    opt => opt.MapFrom(s => s.Status.GetFsmStatusDescriptionBulkCheck(s.Tier)))
                .ForMember(d => d.ErrorCode,
                    opt => opt.MapFrom(s => s.Status == nameof(CheckEligibilityStatus.error) ? s.ErrorCode : null))
                .ForMember(d => d.CorrelationId,
                    opt => opt.MapFrom(s => s.Status == nameof(CheckEligibilityStatus.error) ? s.EligibilityCheckID : null));

            CreateMap<CheckEligibilityItem, BulkExport>()
                .IncludeBase<CheckEligibilityItem, BulkExportBase>()
                .ForMember(d => d.EligibilityEndDate,
                    opt => opt.MapFrom(s => s.EligibilityEndDate));
        }
    }
}
